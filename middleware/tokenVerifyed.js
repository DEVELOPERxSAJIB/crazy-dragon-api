const JWT = require("jsonwebtoken");
const createError = require("http-errors");
const User = require("../models/User");
require("dotenv").config({ quiet: true });

const isAuthenticatedUser = async (req, res, next) => {
  try {
    const accessToken = req.cookies.accessToken;

    if (!accessToken) {
      // Don't log this as it's expected when users aren't logged in
      throw createError(401, "Login first to access this resource");
    }

    // Verify JWT token with proper error handling
    let decode;
    try {
      decode = JWT.verify(accessToken, process.env.JWT_ACCESS_KEY);
    } catch (jwtError) {
      if (jwtError.name === "TokenExpiredError") {
        throw createError(401, "Token expired, please login again");
      } else if (jwtError.name === "JsonWebTokenError") {
        throw createError(401, "Invalid token, please login again");
      } else {
        throw createError(401, "Token verification failed");
      }
    }

    if (!decode || !decode.user) {
      throw createError(400, "Invalid token payload");
    }

    // Find user with error handling
    const user = await User.findById(decode.user).select("-password");

    if (!user) {
      if (process.env.NODE_ENV === "DEVELOPMENT") {
        console.error("❌ User not found in database for ID:", decode.user);
      }
      throw createError(404, "User account not found or has been deleted");
    }

    // Check if user account is active
    if (user.status === "inactive" || user.status === "banned") {
      throw createError(403, "Account is inactive or banned");
    }

    req.user = user;
    next();
  } catch (error) {
    // Only log unexpected authentication errors (not normal "no token" cases)
    if (error.status !== 401) {
      console.error("❌ Authentication middleware error:", error.message);
    }
    next(error);
  }
};

/**
 * Middleware to check if user is admin
 */
const isAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      throw createError(401, "Please login to access this resource");
    }

    if (req.user.role !== "admin" && req.user.role !== "super_admin") {
      throw createError(403, "Access denied. Admin only.");
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { isAuthenticatedUser, isAdmin };
