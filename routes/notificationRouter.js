const express = require("express");
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification,
} = require("../controller/notificationController");
const { isAuthenticatedUser, isAdmin } = require("../middleware/tokenVerifyed");

const router = express.Router();

// All routes require authentication
router.use(isAuthenticatedUser);

router.get("/", getNotifications);
router.put("/:id/read", markAsRead);
router.put("/read-all", markAllAsRead);
router.delete("/:id", deleteNotification);

// Admin routes
router.post("/", isAdmin, createNotification);

module.exports = router;
