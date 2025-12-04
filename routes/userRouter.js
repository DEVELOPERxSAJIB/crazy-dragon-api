const express = require("express");
const {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  getUserById,
  deleteUser,
  updateUserProfile,
  toggleUserStatus,
  getUserOrders,
} = require("../controller/userController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");
const { isAdmin } = require("../middleware/isAdmin");
const upload = require("../middleware/upload");

const userRoute = express.Router();

// User routes (authenticated users only)
userRoute
  .route("/profile")
  .put(isAuthenticatedUser, upload.single("photo"), updateUserProfile);

// Admin routes (require authentication and admin access)
userRoute.use(isAuthenticatedUser);
userRoute.use(isAdmin);

// Get all users
userRoute.route("/all").get(getAllUsers);

// Get user by ID
userRoute.route("/:id").get(getUserById);

// Update user role
userRoute.route("/:id/role").patch(updateUserRole);

// Update user status (ban/unban)
userRoute.route("/:id/status").patch(updateUserStatus);

// Toggle user active status
userRoute.route("/:id/toggle-status").patch(toggleUserStatus);

// Get user order history
userRoute.route("/:id/orders").get(getUserOrders);

// Delete user
userRoute.route("/:id").delete(deleteUser);

module.exports = userRoute;
