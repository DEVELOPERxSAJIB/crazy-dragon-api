const createError = require("http-errors");
const Notification = require("../models/Notification");
const { successResponse } = require("./responseController");
const {
  emitNotificationToUser,
  emitNotificationToAdmin,
} = require("../utils/socketManager");

/**
 * @DESC Get user notifications
 * @ROUTE /api/v1/notifications
 * @method GET
 * @access private
 */
const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { limit = 20, page = 1, unreadOnly = false } = req.query;

    const query = { user: userId };
    if (unreadOnly === "true") {
      query.isRead = false;
    }

    const skip = (page - 1) * limit;

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate("order", "orderNumber status");

    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({
      user: userId,
      isRead: false,
    });

    successResponse(res, {
      statusCode: 200,
      message: "Notifications fetched successfully",
      payload: {
        notifications,
        unreadCount,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / limit),
          limit: parseInt(limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Mark notification as read
 * @ROUTE /api/v1/notifications/:id/read
 * @method PUT
 * @access private
 */
const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOne({ _id: id, user: userId });

    if (!notification) {
      throw createError(404, "Notification not found");
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    }

    successResponse(res, {
      statusCode: 200,
      message: "Notification marked as read",
      payload: { notification },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Mark all notifications as read
 * @ROUTE /api/v1/notifications/mark-all-read
 * @method PUT
 * @access private
 */
const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user._id;

    await Notification.updateMany(
      { user: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    successResponse(res, {
      statusCode: 200,
      message: "All notifications marked as read",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Delete notification
 * @ROUTE /api/v1/notifications/:id
 * @method DELETE
 * @access private
 */
const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOneAndDelete({
      _id: id,
      user: userId,
    });

    if (!notification) {
      throw createError(404, "Notification not found");
    }

    successResponse(res, {
      statusCode: 200,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Create notification (Internal use or Admin)
 * @ROUTE /api/v1/notifications/create
 * @method POST
 * @access private/admin
 */
const createNotification = async (req, res, next) => {
  try {
    const { userId, type, title, message, orderId, data, priority } = req.body;

    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      order: orderId,
      data,
      priority,
    });

    // Emit socket event using socket manager
    const io = req.app.get("io");
    if (io) {
      emitNotificationToUser(io, userId, notification);
    }

    successResponse(res, {
      statusCode: 201,
      message: "Notification created successfully",
      payload: { notification },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper function to create and emit notification
 */
const sendNotification = async (io, userId, notificationData) => {
  try {
    const notification = await Notification.create({
      user: userId,
      ...notificationData,
    });

    // Emit to user's socket room using socket manager
    if (io) {
      emitNotificationToUser(io, userId, notification);
    }

    return notification;
  } catch (error) {
    console.error("Error sending notification:", error);
    return null;
  }
};

/**
 * Send notification to all admins
 */
const sendAdminNotification = async (io, notificationData) => {
  try {
    // Emit to admin room using socket manager
    if (io) {
      emitNotificationToAdmin(io, notificationData);
    }
  } catch (error) {
    console.error("Error sending admin notification:", error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification,
  sendNotification,
  sendAdminNotification,
};
