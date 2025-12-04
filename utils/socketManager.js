/**
 * Socket.IO Manager - Centralized socket event emitter
 * Handles all real-time notifications for orders, delivery tracking, and admin updates
 */

/**
 * Get IO instance from app with error handling
 */
const getIO = (req) => {
  try {
    const io = req.app.get("io");
    if (!io) {
      console.warn("⚠️  Socket.IO instance not found in app");
      return null;
    }
    return io;
  } catch (error) {
    console.error("❌ Error getting Socket.IO instance:", error.message);
    return null;
  }
};

/**
 * Emit new order notification to admin and kitchen
 * @param {Object} io - Socket.IO instance
 * @param {Object} order - Order object
 */
const emitNewOrder = (io, order) => {
  if (!io) {
    console.warn("⚠️  Cannot emit new order: Socket.IO instance is null");
    return;
  }

  if (!order) {
    console.error("❌ Cannot emit new order: Order object is null");
    return;
  }

  try {
    const orderData = {
      orderId: order._id,
      orderNumber: order.orderNumber,
      customer: order.user?.name || "Guest",
      customerId: order.user?._id,
      totalAmount: order.pricing?.total || order.totalPrice || 0,
      items: order.items?.length || 0,
      deliveryAddress: order.deliveryInfo?.address,
      paymentMethod: order.payment?.method,
      createdAt: order.createdAt,
      status: order.status,
    };

    // Emit to admin room
    io.to("admin_room").emit("new_order", {
      message: `New order #${order.orderNumber} received!`,
      order: orderData,
      timestamp: new Date(),
    });

    // Emit to kitchen room
    io.to("kitchen_room").emit("new_order", {
      message: `New order #${order.orderNumber} to prepare`,
      order: orderData,
      timestamp: new Date(),
    });
  } catch (error) {
    // Error emitting new order notification silently logged
  }
};

/**
 * Emit order status update to customer and admin
 * @param {Object} io - Socket.IO instance
 * @param {Object} order - Order object
 * @param {String} previousStatus - Previous order status
 */
const emitOrderStatusUpdate = (io, order, previousStatus) => {
  const statusMessages = {
    pending: "Order pending",
    accepted: "Order accepted",
    confirmed: "Order confirmed",
    out_for_delivery: "On the way",
    delivered: "Order delivered",
    cancelled: "Order cancelled",
    rejected: "Order rejected",
  };

  const orderData = {
    orderId: order._id,
    orderNumber: order.orderNumber,
    status: order.status,
    previousStatus,
    customer: order.user?.name,
    customerId: order.user?._id,
    totalAmount: order.totalPrice || order.pricing?.total,
    updatedAt: new Date(),
  };

  // Emit to customer only (not admin - they initiated the change)
  if (order.user?._id) {
    const customerMessage =
      statusMessages[order.status] ||
      `Your order status has been updated to ${order.status}`;

    io.to(`user_${order.user._id}`).emit("order_status_updated", {
      message: customerMessage,
      order: orderData,
      timestamp: new Date(),
    });
  }

  // Don't emit to admin room - admin initiated this change
  // Only log for debugging
};

/**
 * Emit delivery tracking update
 * @param {Object} io - Socket.IO instance
 * @param {Object} deliveryData - Delivery tracking data
 */
const emitDeliveryUpdate = (io, deliveryData) => {
  const {
    orderId,
    orderNumber,
    customerId,
    location,
    status,
    estimatedTime,
    deliveryStaffName,
  } = deliveryData;

  const trackingData = {
    orderId,
    orderNumber,
    location,
    status,
    estimatedTime,
    deliveryStaffName,
    timestamp: new Date(),
  };

  // Emit to customer
  if (customerId) {
    io.to(`user_${customerId}`).emit("delivery_tracking_update", {
      message: `Your delivery is ${status}`,
      tracking: trackingData,
      timestamp: new Date(),
    });
  }

  // Emit to admin room
  io.to("admin_room").emit("delivery_tracking_update", {
    message: `Delivery update for order #${orderNumber}`,
    tracking: trackingData,
    timestamp: new Date(),
  });
};

/**
 * Emit order cancelled notification
 * @param {Object} io - Socket.IO instance
 * @param {Object} order - Order object
 * @param {String} reason - Cancellation reason
 */
const emitOrderCancelled = (io, order, reason = "") => {
  const orderData = {
    orderId: order._id,
    orderNumber: order.orderNumber,
    customer: order.user?.name,
    customerId: order.user?._id,
    reason,
    cancelledAt: new Date(),
  };

  // Emit to customer
  if (order.user?._id) {
    io.to(`user_${order.user._id}`).emit("order_cancelled", {
      message: `Your order #${order.orderNumber} has been cancelled`,
      order: orderData,
      reason,
      timestamp: new Date(),
    });
  }

  // Emit to admin room
  io.to("admin_room").emit("order_cancelled", {
    message: `Order #${order.orderNumber} has been cancelled`,
    order: orderData,
    reason,
    timestamp: new Date(),
  });
};

/**
 * Emit payment confirmation
 * @param {Object} io - Socket.IO instance
 * @param {Object} paymentData - Payment data
 */
const emitPaymentConfirmation = (io, paymentData) => {
  const { orderId, orderNumber, customerId, amount, method, status } =
    paymentData;

  // Emit to customer
  if (customerId) {
    io.to(`user_${customerId}`).emit("payment_confirmed", {
      message: `Payment of $${amount} confirmed for order #${orderNumber}`,
      payment: {
        orderId,
        orderNumber,
        amount,
        method,
        status,
        timestamp: new Date(),
      },
    });
  }

  // Emit to admin room
  io.to("admin_room").emit("payment_confirmed", {
    message: `Payment received for order #${orderNumber}`,
    payment: {
      orderId,
      orderNumber,
      amount,
      method,
      status,
      timestamp: new Date(),
    },
  });
};

/**
 * Emit general notification to user
 * @param {Object} io - Socket.IO instance
 * @param {String} userId - User ID
 * @param {Object} notification - Notification object
 */
const emitNotificationToUser = (io, userId, notification) => {
  io.to(`user_${userId}`).emit("new_notification", {
    ...notification,
    timestamp: new Date(),
  });
};

/**
 * Emit general notification to admin
 * @param {Object} io - Socket.IO instance
 * @param {Object} notification - Notification object
 */
const emitNotificationToAdmin = (io, notification) => {
  io.to("admin_room").emit("new_notification", {
    ...notification,
    timestamp: new Date(),
  });
};

/**
 * Broadcast message to all connected clients
 * @param {Object} io - Socket.IO instance
 * @param {String} event - Event name
 * @param {Object} data - Data to broadcast
 */
const broadcastToAll = (io, event, data) => {
  io.emit(event, {
    ...data,
    timestamp: new Date(),
  });
};

module.exports = {
  getIO,
  emitNewOrder,
  emitOrderStatusUpdate,
  emitDeliveryUpdate,
  emitOrderCancelled,
  emitPaymentConfirmation,
  emitNotificationToUser,
  emitNotificationToAdmin,
  broadcastToAll,
};
