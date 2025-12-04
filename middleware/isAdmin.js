const createError = require("http-errors");

/**
 * Middleware to check if user is admin or super_admin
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

module.exports = { isAdmin };
