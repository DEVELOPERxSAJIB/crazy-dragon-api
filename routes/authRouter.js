const express = require("express");
const passport = require("../config/passport");
const {
  processRegistration,
  userLogin,
  userLogout,
  verifyRegister,
  forgotPassword,
  loggedInUser,
  resetPassword,
  changePassword,
} = require("../controller/authController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");
const { createJsonWebToken } = require("../helper/jsonWebToken");

// init router
const authRoute = express.Router();

authRoute.route("/process-register").post(processRegistration);
authRoute.route("/verify-register").post(verifyRegister);
authRoute.route("/forgot-password").post(forgotPassword);
authRoute.route("/reset-password").put(resetPassword);
authRoute.route("/change-password").put(isAuthenticatedUser, changePassword);
authRoute.route("/me").get(isAuthenticatedUser, loggedInUser);
authRoute.route("/login").post(userLogin);
authRoute.route("/logout").post(isAuthenticatedUser, userLogout);

// Google OAuth routes
authRoute.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

authRoute.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${process.env.CLIENT_URL}/signin?error=google_auth_failed`,
    session: false,
  }),
  (req, res) => {
    try {
      console.log(
        "🎯 Google callback success, creating JWT for user:",
        req.user.email
      );
      console.log("User ID:", req.user._id);
      console.log("User ID type:", typeof req.user._id);

      // Create JWT token with user ID as string (middleware expects to use this ID to find user)
      const token = createJsonWebToken(
        { user: req.user._id.toString() },
        process.env.JWT_ACCESS_KEY,
        "30d"
      );

      console.log("🎫 JWT token created successfully");

      // Set token in cookie with same settings as normal login
      res.cookie("accessToken", token, {
        maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
        httpOnly: true,
        secure: process.env.NODE_ENV === "PRODUCTION",
        sameSite: process.env.NODE_ENV === "PRODUCTION" ? "none" : "lax",
        path: "/",
        domain: process.env.NODE_ENV === "PRODUCTION" ? undefined : "localhost", // Allow cookie across ports in dev
      });

      console.log("✅ JWT cookie set, redirecting to frontend");
      const redirectUrl = `${process.env.CLIENT_URL}?auth=success`;
      console.log("🔀 Redirect URL:", redirectUrl);

      // Send HTML with meta refresh as fallback
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta http-equiv="refresh" content="0;url=${redirectUrl}">
          <script>
            window.location.href = "${redirectUrl}";
          </script>
        </head>
        <body>
          <p>Login successful! Redirecting...</p>
          <p>If you are not redirected, <a href="${redirectUrl}">click here</a>.</p>
        </body>
        </html>
      `);
    } catch (error) {
      console.error("❌ Error in Google callback:", error);
      const errorUrl = `${process.env.CLIENT_URL}/signin?error=token_generation_failed`;
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta http-equiv="refresh" content="0;url=${errorUrl}">
          <script>
            window.location.href = "${errorUrl}";
          </script>
        </head>
        <body>
          <p>Error during login. Redirecting...</p>
          <p>If you are not redirected, <a href="${errorUrl}">click here</a>.</p>
        </body>
        </html>
      `);
    }
  }
);

// Facebook OAuth routes
authRoute.get(
  "/facebook",
  passport.authenticate("facebook", { scope: ["email"] })
);

authRoute.get(
  "/facebook/callback",
  passport.authenticate("facebook", {
    failureRedirect: `${process.env.CLIENT_URL}/signin?error=facebook_auth_failed`,
    session: false,
  }),
  (req, res) => {
    try {
      console.log(
        "🎯 Facebook callback success, creating JWT for user:",
        req.user.email
      );
      console.log("User ID:", req.user._id);
      console.log("User ID type:", typeof req.user._id);

      // Create JWT token with user ID as string (middleware expects to use this ID to find user)
      const token = createJsonWebToken(
        { user: req.user._id.toString() },
        process.env.JWT_ACCESS_KEY,
        "30d"
      );

      console.log("🎫 JWT token created successfully");

      // Set token in cookie with same settings as normal login
      res.cookie("accessToken", token, {
        maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
        httpOnly: true,
        secure: process.env.NODE_ENV === "PRODUCTION",
        sameSite: process.env.NODE_ENV === "PRODUCTION" ? "none" : "lax",
        path: "/",
      });

      console.log("✅ JWT cookie set, redirecting to frontend");

      // Redirect to frontend with success
      res.redirect(`${process.env.CLIENT_URL}?auth=success`);
    } catch (error) {
      console.error("❌ Error in Facebook callback:", error);
      res.redirect(
        `${process.env.CLIENT_URL}/signin?error=token_generation_failed`
      );
    }
  }
);

module.exports = authRoute;
