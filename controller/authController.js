const createError = require("http-errors");
const User = require("../models/User");
const { createJsonWebToken } = require("../helper/jsonWebToken");
const {
  replaceDotWithHeypen,
  replaceHeypenWithDot,
} = require("../helper/dotToHyphen");
const emailWithNodemailer = require("../utils/sendEmail");
const { successResponse } = require("./responseController");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const verifyResetToken = require("../utils/verifyResetToken");
require("dotenv").config({ quiet: true });

/**
 * @DESC Process user Registration
 * @ROUTE api/v1/auth/process-register
 * @method POST
 * @access public
 */
const processRegistration = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      throw createError(400, "All fields are required");
    }

    const userExists = await User.exists({ email: email });

    if (userExists) {
      throw createError(
        400,
        "User already exists with this email. Please login"
      );
    }

    // Generate 6 digit code
    const activationCode = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // create jwt
    const token = createJsonWebToken(
      { name, email, password, activationCode },
      process.env.JWT_ACTIVATION_KEY,
      "10m"
    );

    // setup token for client
    const clientAcceptAbleToken = replaceDotWithHeypen(token);

    // prepare email
    const emailOptions = {
      email,
      subject: "Account Activation Email",
      html: `<h2>Please click on given link to activate your account</h2>
             <p>${activationCode}</p>`,
    };

    // send email with nodemiler
    try {
      await emailWithNodemailer(emailOptions);
    } catch (emailError) {
      throw createError(503, "Email service is temporarily unavailable");
    }

    successResponse(res, {
      statusCode: 200,
      message: "Please check your email to verify your account",
      payload: {
        token: clientAcceptAbleToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Verify activation code & register user permanently
 * @ROUTE api/v1/auth/verify
 * @method POST
 * @access public
 */
const verifyRegister = async (req, res, next) => {
  try {
    const { token, code } = req.body;

    if (!token) {
      throw createError(400, "Token is missing in the request");
    }

    if (!code) {
      throw createError(400, "Please enter your activation code");
    }

    const serverToken = replaceHeypenWithDot(token);

    // Decode token
    let decoded;
    try {
      decoded = jwt.verify(serverToken, process.env.JWT_ACTIVATION_KEY);
    } catch (err) {
      throw createError(401, "Token expired or invalid");
    }

    const { name, email, password, activationCode } = decoded;

    // Compare codes
    if (activationCode !== code) {
      throw createError(400, "Activation code is incorrect");
    }

    // Save user permanently
    const newUser = await User.create({
      name,
      email,
      password,
    });

    const userWithoutPass = await User.findById(newUser._id).select(
      "-password"
    );

    // create cookies
    const accessToken = createJsonWebToken(
      { user: userWithoutPass._id },
      process.env.JWT_ACCESS_KEY,
      "30d"
    );

    res.cookie("accessToken", accessToken, {
      maxAge: 1000 * 60 * 60 * 24 * 30,
      httpOnly: true,
      secure: process.env.NODE_ENV === "PRODUCTION",
      sameSite: process.env.NODE_ENV === "PRODUCTION" ? "none" : "lax",
      path: "/",
      domain: process.env.NODE_ENV === "PRODUCTION" ? undefined : "localhost", // Allow cookie across ports in dev
    });

    successResponse(res, {
      statusCode: 201,
      message: "Your account is verified successfully",
      payload: {
        user: userWithoutPass,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @Desc Login user with id and password
 * @ROUTE api/v1/auth/login
 * @Method POST
 * @access public
 */
const userLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw createError(400, "All fields are required");
    }

    const user = await User.findOne({ email });

    if (!user) {
      throw createError(404, "Invalid Email or password");
    }

    // Prevent login for deactivated users
    if (user.isActive === false) {
      throw createError(403, "Account is deactivated. Please contact support.");
    }

    const matchPassword = await bcrypt.compare(password, user.password);

    if (!matchPassword) {
      throw createError(404, "Invalid Email or password");
    }

    // create cookies
    const accessToken = createJsonWebToken(
      { user: user._id },
      process.env.JWT_ACCESS_KEY,
      "30d"
    );

    res.cookie("accessToken", accessToken, {
      maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
      httpOnly: true,
      secure: process.env.NODE_ENV === "PRODUCTION",
      sameSite: process.env.NODE_ENV === "PRODUCTION" ? "none" : "lax",
      path: "/",
      domain: process.env.NODE_ENV === "PRODUCTION" ? undefined : "localhost", // Allow cookie across ports in dev
    });

    const userWithOutPass = await User.findOne({ email }).select("-password");

    successResponse(res, {
      statusCode: 200,
      message: "User successfully logged in",
      payload: {
        user: userWithOutPass,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC User Logout
 * @ROUTE api/v1/auth/logout
 * @method POST
 * @access private
 */
const userLogout = async (req, res, next) => {
  try {
    res.clearCookie("accessToken", null, {
      expires: new Date(),
      httpOnly: true,
    });

    successResponse(res, {
      statusCode: 200,
      message: "Token has been removed and user logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Forget password
 * @ROUTE api/v1/auth/forget-password
 * @method POST
 * @access public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });

    // if existing user not found
    if (!user) {
      throw createError(404, "No such user registred with this email yet");
    }

    const token = createJsonWebToken(
      { email },
      process.env.JWT_RESET_PASSWORD_KEY,
      "10m"
    );

    // make token accessible
    const acceptableTokenForClient = replaceDotWithHeypen(token);

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${acceptableTokenForClient}`;
    // prepare for sent email
    const emailOptions = {
      email: user.email,
      subject: "Reset your password",
      html: `<h2>Please click on given link to reset your password</h2>
             <a href="${resetUrl}" clicktracking=off>${resetUrl}</a>`,
    };

    // send email with nodemailer
    try {
      await emailWithNodemailer(emailOptions);
    } catch (emailError) {
      throw createError(
        503,
        "Password reset email could not be sent. Please try again later."
      );
    }

    successResponse(res, {
      statusCode: 200,
      message: `A reset password link was sent to email`,
      payload: { token: acceptableTokenForClient },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Resets the password
 * @ROUTE api/v1/auth/reset-password
 * @method PUT
 * @access private
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, password, confirmPassword } = req.body;
    const serverAcceptableToken = replaceHeypenWithDot(token);

    const { valid, expired, decoded } = verifyResetToken(serverAcceptableToken);

    if (!valid) {
      if (expired) {
        return next(
          createError(400, "Reset link expired. Please request a new one.")
        );
      }
      return next(createError(400, "Invalid or tampered token."));
    }

    const user = await User.findOne({ email: decoded.email });

    if (!user) {
      throw createError(404, "User not found for reset Password");
    }

    if (password !== confirmPassword) {
      throw createError(400, "Confirm password not matched");
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      { password },
      { new: true }
    ).select("-password");

    successResponse(res, {
      statusCode: 200,
      message: "Password reset successfully. Please login",
      payload: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC LOGGEDIN USER DETAILS
 * @ROUTE api/v1/auth/me
 * @method GET
 * @access private
 */
const loggedInUser = async (req, res, next) => {
  try {
    return successResponse(res, {
      statusCode: 200,
      message: "Logged in user details",
      payload: { user: req.user },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Resets the password
 * @ROUTE api/v1/auth/password-change
 * @method PUT
 * @access private
 */
const changePassword = async (req, res, next) => {
  try {
    const id = req.user.id;
    const { oldPassword, newPassword, confirmNewPassword } = req.body;

    if (!oldPassword || !newPassword || !confirmNewPassword) {
      throw createError(400, "All feilds are required");
    }

    const user = await User.findById(id);

    // Check if user signed up with OAuth (Google/Facebook)
    if (user.googleId || user.facebookId) {
      throw createError(
        400,
        "Cannot change password for OAuth accounts. You signed up with Google/Facebook."
      );
    }

    // check previous user password
    const isPasswordMatch = bcrypt.compareSync(oldPassword, user.password);

    if (!isPasswordMatch) {
      throw createError(400, "old password mismatch");
    }

    if (newPassword !== confirmNewPassword) {
      throw createError(400, "Confirm password not matched");
    }

    const updatedPassUser = await User.findByIdAndUpdate(
      id,
      {
        password: newPassword,
      },
      { new: true }
    ).select("-password");

    res.clearCookie("accessToken", null, {
      httpOnly: true,
    });

    successResponse(res, {
      success: true,
      message: "Password updated successfully. Please login again",
      payload: {
        user: updatedPassUser,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  processRegistration,
  verifyRegister,
  userLogin,
  userLogout,
  forgotPassword,
  resetPassword,
  changePassword,
  loggedInUser,
};
