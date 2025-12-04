/**
 * Centralized Error Handling Utility
 * Provides consistent error handling across the application
 */

const createError = require("http-errors");

/**
 * Async wrapper to catch errors in async functions
 * Usage: asyncHandler(async (req, res, next) => { ... })
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Safe JSON parse with fallback
 */
const safeJsonParse = (str, fallback = null) => {
  try {
    return JSON.parse(str);
  } catch (error) {
    console.warn(`⚠️  JSON parse failed: ${error.message}`);
    return fallback;
  }
};

/**
 * Safe property access with fallback
 */
const safeGet = (obj, path, fallback = null) => {
  try {
    const keys = path.split(".");
    let result = obj;

    for (const key of keys) {
      if (result === null || result === undefined) {
        return fallback;
      }
      result = result[key];
    }

    return result !== undefined ? result : fallback;
  } catch (error) {
    console.warn(`⚠️  Safe get failed for path '${path}':`, error.message);
    return fallback;
  }
};

/**
 * Validate required fields in request body
 */
const validateRequiredFields = (body, requiredFields) => {
  const missing = [];

  for (const field of requiredFields) {
    if (!body[field] && body[field] !== 0 && body[field] !== false) {
      missing.push(field);
    }
  }

  if (missing.length > 0) {
    throw createError(400, `Missing required fields: ${missing.join(", ")}`);
  }
};

/**
 * Validate MongoDB ObjectId
 */
const validateObjectId = (id, fieldName = "ID") => {
  const mongoose = require("mongoose");

  if (!id) {
    throw createError(400, `${fieldName} is required`);
  }

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError(400, `Invalid ${fieldName} format`);
  }

  return id;
};

/**
 * Safe database operation wrapper
 */
const safeDatabaseOperation = async (
  operation,
  errorMessage = "Database operation failed"
) => {
  try {
    return await operation();
  } catch (error) {
    console.error(`❌ Database operation error:`, error);

    // Handle specific MongoDB errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      throw createError(400, `Validation error: ${messages.join(", ")}`);
    }

    if (error.name === "CastError") {
      throw createError(400, "Invalid data format provided");
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      throw createError(409, `${field} already exists`);
    }

    // Generic database error
    throw createError(500, errorMessage);
  }
};

/**
 * Log error with context
 */
const logError = (error, context = {}) => {
  const errorInfo = {
    timestamp: new Date().toISOString(),
    error: {
      name: error.name,
      message: error.message,
      status: error.status || error.statusCode,
      stack: process.env.NODE_ENV === "DEVELOPMENT" ? error.stack : undefined,
    },
    context,
  };

  console.error("❌ Error logged:", JSON.stringify(errorInfo, null, 2));

  return errorInfo;
};

/**
 * Handle API rate limiting errors
 */
const handleRateLimit = (req, res, next) => {
  return (err, req, res, next) => {
    if (err.status === 429) {
      return res.status(429).json({
        success: false,
        message: "Too many requests, please try again later",
        retryAfter: err.headers && err.headers["retry-after"],
      });
    }
    next(err);
  };
};

/**
 * Sanitize user input to prevent XSS
 */
const sanitizeInput = (input) => {
  if (typeof input !== "string") return input;

  return input
    .replace(/[<>]/g, "") // Remove basic HTML tags
    .trim(); // Remove whitespace
};

/**
 * Check if error is operational (known/expected) vs programming error
 */
const isOperationalError = (error) => {
  if (error.status || error.statusCode) return true;
  if (error.name === "ValidationError") return true;
  if (error.name === "CastError") return true;
  if (error.name === "JsonWebTokenError") return true;
  if (error.name === "TokenExpiredError") return true;

  return false;
};

/**
 * Format error for API response
 */
const formatErrorResponse = (error) => {
  const response = {
    success: false,
    message: error.message || "An error occurred",
  };

  // Add additional info in development
  if (process.env.NODE_ENV === "DEVELOPMENT") {
    response.error = {
      name: error.name,
      stack: error.stack,
    };
  }

  return response;
};

/**
 * Graceful shutdown handler
 */
const gracefulShutdown = (server, signal) => {
  console.log(`\n🔄 ${signal} received. Starting graceful shutdown...`.yellow);

  server.close((err) => {
    if (err) {
      console.error("❌ Error during server shutdown:", err);
      process.exit(1);
    }

    console.log("✅ Server closed successfully".green);

    // Close database connection
    const mongoose = require("mongoose");
    mongoose.connection.close(() => {
      console.log("✅ Database connection closed".green);
      process.exit(0);
    });
  });

  // Force close after timeout
  setTimeout(() => {
    console.error(
      "🔥 Could not close connections in time, forcefully shutting down".red
    );
    process.exit(1);
  }, 10000);
};

module.exports = {
  asyncHandler,
  safeJsonParse,
  safeGet,
  validateRequiredFields,
  validateObjectId,
  safeDatabaseOperation,
  logError,
  handleRateLimit,
  sanitizeInput,
  isOperationalError,
  formatErrorResponse,
  gracefulShutdown,
};
