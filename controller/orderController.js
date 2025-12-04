const createError = require("http-errors");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Store = require("../models/Store");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { successResponse } = require("./responseController");
const {
  generateKitchenReceipt,
  generateCustomerReceipt,
  printToThermalPrinter,
} = require("../utils/thermalPrinter");
const {
  getIO,
  emitNewOrder,
  emitOrderStatusUpdate,
} = require("../utils/socketManager");

/**
 * Helper function to validate user from request
 */
const validateUser = (req, requiredRole = null) => {
  if (!req.user) {
    throw createError(401, "User authentication required");
  }

  if (!req.user._id) {
    throw createError(400, "Invalid user data");
  }

  if (
    requiredRole &&
    req.user.role !== requiredRole &&
    req.user.role !== "admin" &&
    req.user.role !== "super_admin"
  ) {
    throw createError(403, `Access denied. ${requiredRole} role required.`);
  }

  return req.user;
};

/**
 * Helper function to get restaurant info from store
 */
const getRestaurantInfo = async () => {
  try {
    const store = await Store.findOne({
      isActive: true,
      "settings.showOnWebsite": true,
    });

    if (store && store.address) {
      // Safely build address with null checks
      let formattedAddress = "";

      if (store.address.fullAddress) {
        formattedAddress = store.address.fullAddress;
      } else {
        // Build address from parts with safety checks
        const addressParts = [];
        if (store.address.street) addressParts.push(store.address.street);
        if (store.address.postalCode && store.address.city) {
          addressParts.push(
            `${store.address.postalCode} ${store.address.city}`
          );
        } else if (store.address.city) {
          addressParts.push(store.address.city);
        }
        if (store.address.country) addressParts.push(store.address.country);

        formattedAddress = addressParts.join(", ") || "Address not available";
      }

      return {
        name: store.name || "Crazy Dragon",
        address: formattedAddress,
        phone: store.contact?.phone || "+31 6 1234 5678",
        email: store.contact?.email || "info@crazydragon.nl",
        taxNumber: store.taxInfo?.taxNumber || "NL123456789B01",
        website: store.contact?.website || "www.crazydragon.nl",
      };
    }
  } catch (error) {
    console.error("❌ Error fetching store info:", error.message);
    console.error("Stack:", error.stack);
  }

  // Fallback to default values if store not found or error occurred
  console.log("⚠️  Using fallback restaurant info");
  return {
    name: "Crazy Dragon",
    address: "Zeesluisweg 18, 2583 DR Den Haag, Netherlands",
    phone: "+31 6 1234 5678",
    email: "info@crazydragon.nl",
    taxNumber: "NL123456789B01",
    website: "www.crazydragon.nl",
  };
};

/**
 * @DESC Create new order
 * @ROUTE /api/v1/orders
 * @method POST
 * @access private
 */
const createOrder = async (req, res, next) => {
  try {
    // Validate user authentication
    const user = validateUser(req);
    const userId = user._id;

    const { customerInfo, deliveryInfo, pricing, payment, voucher, notes } =
      req.body;

    // Validate required fields
    if (!customerInfo || !deliveryInfo || !pricing || !payment) {
      throw createError(400, "All order details are required");
    }

    // Get user's cart
    const cart = await Cart.findOne({ user: userId }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      throw createError(400, "Cart is empty");
    }

    // Prepare order items from cart
    const orderItems = cart.items.map((item) => {
      const orderItem = {
        product: item.product._id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      };

      // Only add optional fields if they exist and are not null/undefined
      if (item.product.image?.url) {
        orderItem.image = item.product.image.url;
      }

      // Check if selectedRecommendedAddons is a valid array with items
      if (
        Array.isArray(item.selectedRecommendedAddons) &&
        item.selectedRecommendedAddons.length > 0
      ) {
        orderItem.selectedRecommendedAddons = item.selectedRecommendedAddons;
      }

      if (item.notes && item.notes.trim()) {
        orderItem.notes = item.notes.trim();
      }

      return orderItem;
    });

    // Create order
    const order = await Order.create({
      user: userId,
      items: orderItems,
      customerInfo: {
        firstName: customerInfo.firstName,
        lastName: customerInfo.lastName,
        email: customerInfo.email || req.user.email,
        phone: customerInfo.phone,
      },
      deliveryInfo,
      pricing,
      payment: {
        method: payment.method,
        status: "pending",
      },
      voucher,
      notes,
      status: "pending",
      statusHistory: [
        {
          status: "pending",
          timestamp: new Date(),
          note: "Order created",
        },
      ],
    });

    // Only clear cart for cash payments (immediate)
    // For card/iDEAL, cart will be cleared after payment confirmation
    if (payment.method === "cash") {
      cart.items = [];
      await cart.save();

      // Send real-time notification to admin/kitchen ONLY for cash payments
      // For card/iDEAL payments, this will be sent after payment confirmation
      const io = getIO(req);
      if (io) {
        // Populate order for real-time update
        const populatedOrder = await Order.findById(order._id)
          .populate("user", "name email")
          .populate("items.product", "name price");

        // Use centralized socket manager for consistent event handling
        emitNewOrder(io, populatedOrder);
      }

      // Create notification for user (cash payment confirmed)
      await Notification.create({
        user: userId,
        type: "order_placed",
        title: "Order Placed Successfully",
        message: `Your order #${order.orderNumber} has been placed successfully`,
        data: {
          orderId: order._id,
          orderNumber: order.orderNumber,
          total: order.pricing.total,
        },
        priority: "high",
      });
    } else {
      // For card/iDEAL payments, create a "pending payment" notification
      await Notification.create({
        user: userId,
        type: "payment_pending",
        title: "Complete Your Payment",
        message: `Please complete the payment for order #${order.orderNumber}`,
        data: {
          orderId: order._id,
          orderNumber: order.orderNumber,
          total: order.pricing.total,
        },
        priority: "high",
      });
    }

    successResponse(res, {
      statusCode: 201,
      message: "Order created successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get user orders
 * @ROUTE /api/v1/orders/orders
 * @method GET
 * @access private
 */
const getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status, limit = 10, page = 1 } = req.query;

    const query = { user: userId };
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate("items.product", "name image");

    const total = await Order.countDocuments(query);

    successResponse(res, {
      statusCode: 200,
      message: "Orders fetched successfully",
      payload: {
        orders,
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
 * @DESC Get single order by ID
 * @ROUTE /api/v1/orders/:id
 * @method GET
 * @access private
 */
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const order = await Order.findById(id).populate(
      "items.product",
      "name image"
    );

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Check if order belongs to user (unless admin)
    if (
      order.user.toString() !== userId.toString() &&
      req.user.role !== "admin"
    ) {
      throw createError(403, "Not authorized to view this order");
    }

    successResponse(res, {
      statusCode: 200,
      message: "Order fetched successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get all orders (Admin)
 * @ROUTE /api/v1/orders/all
 * @method GET
 * @access private/admin
 */
const getAllOrders = async (req, res, next) => {
  try {
    const {
      status,
      startDate,
      endDate,
      search,
      limit = 20,
      page = 1,
    } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    // Search by order number, customer name, email, or phone
    if (search) {
      const searchRegex = new RegExp(search, "i");

      // First try to find users matching the search
      const matchingUsers = await User.find({
        $or: [
          { name: searchRegex },
          { email: searchRegex },
          { phone: searchRegex },
        ],
      }).select("_id");

      const userIds = matchingUsers.map((u) => u._id);

      query.$or = [
        { orderNumber: searchRegex },
        { "customerInfo.firstName": searchRegex },
        { "customerInfo.lastName": searchRegex },
        { "customerInfo.email": searchRegex },
        { "customerInfo.phone": searchRegex },
        { user: { $in: userIds } },
      ];
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate("user", "name email")
      .populate("items.product", "name image")
      .populate("assignedTo.delivery", "name email phone")
      .populate("assignedTo.kitchen", "name email");

    const total = await Order.countDocuments(query);

    successResponse(res, {
      statusCode: 200,
      message: "Orders fetched successfully",
      payload: {
        orders,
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
 * @DESC Update order status (Admin)
 * @ROUTE /api/v1/orders/:id/status
 * @method PUT
 * @access private/admin
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    // Validate user authentication first
    const user = validateUser(req);

    const { id } = req.params;
    const { status, estimatedDeliveryTime } = req.body;

    const validStatuses = [
      "pending",
      "accepted",
      "confirmed",
      "out_for_delivery",
      "delivered",
      "cancelled",
      "rejected",
    ];

    if (!validStatuses.includes(status)) {
      throw createError(400, "Invalid status");
    }

    const order = await Order.findById(id).populate("user", "name email");

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Check if user is delivery staff
    if (user.role === "delivery_staff") {
      // Verify the order is assigned to this delivery staff
      const assignedDeliveryId = order.assignedTo?.delivery?.toString();
      if (assignedDeliveryId !== user._id.toString()) {
        throw createError(403, "You can only update orders assigned to you");
      }

      // Delivery staff can only mark "out_for_delivery" orders as "delivered"
      if (order.status !== "out_for_delivery") {
        throw createError(
          403,
          "You can only update orders that are out for delivery"
        );
      }

      if (status !== "delivered") {
        throw createError(
          403,
          "Delivery staff can only mark orders as delivered"
        );
      }
    }

    const previousStatus = order.status;
    order.status = status;

    // Add to status history
    order.statusHistory.push({
      status,
      timestamp: new Date(),
      updatedBy: req.user._id,
    });

    if (status === "delivered") {
      order.deliveredAt = new Date();
      order.actualDeliveryTime = new Date();

      // Auto-update payment status to "paid" for Cash on Delivery orders
      if (
        order.payment?.method === "cash" &&
        order.payment?.status !== "paid"
      ) {
        order.payment.status = "paid";
        order.payment.paidAt = new Date();
        console.log(
          `💰 Cash on Delivery payment marked as paid for order #${order.orderNumber}`
        );
      }
    }

    if (status === "confirmed") {
      order.preparationTime.started = new Date();
    }

    if (status === "out_for_delivery") {
      order.preparationTime.completed = new Date();
    }

    if (estimatedDeliveryTime) {
      order.estimatedDeliveryTime = new Date(estimatedDeliveryTime);
    }

    await order.save();

    // Send real-time notification using Socket Manager
    const io = getIO(req);
    if (io) {
      // Populate order for complete data
      const populatedOrder = await Order.findById(order._id)
        .populate("user", "name email")
        .populate("items.product", "name price");

      // Use centralized socket manager
      emitOrderStatusUpdate(io, populatedOrder, previousStatus);
    }

    // Create notification
    const notificationMessages = {
      accepted: "Your order has been accepted",
      confirmed: "Your order has been confirmed",
      preparing: "Your order is being prepared",
      ready: "Your order is ready",
      out_for_delivery: "Your order is out for delivery",
      delivered: "Your order has been delivered",
      cancelled: "Your order has been cancelled",
      rejected: "Your order has been rejected",
    };

    await Notification.create({
      user: order.user._id,
      type: `order_${status}`,
      title: `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: notificationMessages[status] || "Order status updated",
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        status,
      },
      priority: status === "delivered" ? "high" : "medium",
    });

    // Return populated order
    const finalOrder = await Order.findById(order._id)
      .populate("user", "name email")
      .populate("items.product", "name price");

    successResponse(res, {
      statusCode: 200,
      message: "Order status updated successfully",
      payload: { order: finalOrder },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update payment status
 * @ROUTE /api/v1/orders/:id/payment
 * @method PUT
 * @access private
 */
const updatePaymentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, transactionId, stripePaymentIntentId } = req.body;

    const order = await Order.findById(id);

    if (!order) {
      throw createError(404, "Order not found");
    }

    order.payment.status = status;
    if (transactionId) order.payment.transactionId = transactionId;
    if (stripePaymentIntentId)
      order.payment.stripePaymentIntentId = stripePaymentIntentId;

    if (status === "paid") {
      order.payment.paidAt = new Date();
      order.status = "confirmed";
    }

    await order.save();

    successResponse(res, {
      statusCode: 200,
      message: "Payment status updated successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Cancel order
 * @ROUTE /api/v1/orders/:id/cancel
 * @method PUT
 * @access private
 */
const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { reason } = req.body;

    const order = await Order.findById(id);

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Check if order belongs to user
    if (
      order.user.toString() !== userId.toString() &&
      req.user.role !== "admin"
    ) {
      throw createError(403, "Not authorized to cancel this order");
    }

    // Can only cancel if not delivered
    if (order.status === "delivered") {
      throw createError(400, "Cannot cancel delivered order");
    }

    order.status = "cancelled";
    order.cancelReason = reason;

    await order.save();

    successResponse(res, {
      statusCode: 200,
      message: "Order cancelled successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Accept order (Admin/Kitchen Staff)
 * @ROUTE /api/v1/orders/:id/accept
 * @method PUT
 * @access private/admin
 */
const acceptOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { estimatedTime } = req.body;

    const order = await Order.findById(id).populate("user", "name email");

    if (!order) {
      throw createError(404, "Order not found");
    }

    if (order.status !== "pending") {
      throw createError(400, "Order has already been processed");
    }

    order.status = "accepted";
    order.statusHistory.push({
      status: "accepted",
      timestamp: new Date(),
      updatedBy: req.user._id,
    });

    if (estimatedTime) {
      order.estimatedDeliveryTime = new Date(
        Date.now() + estimatedTime * 60000
      ); // estimatedTime in minutes
    }

    // Assign to kitchen staff
    order.assignedTo.kitchen = req.user._id;

    await order.save();

    // Generate and print kitchen receipt
    const kitchenReceipt = generateKitchenReceipt(order);
    await printToThermalPrinter(kitchenReceipt, "kitchen_printer");

    order.printStatus.kitchenPrinted = true;
    order.printStatus.printedAt = new Date();
    await order.save();

    // Send real-time notification
    const io = req.app.get("io");
    if (io) {
      io.to(`user_${order.user._id}`).emit("order_accepted", {
        orderId: order._id,
        orderNumber: order.orderNumber,
        estimatedTime: estimatedTime,
      });
    }

    // Create notification
    await Notification.create({
      user: order.user._id,
      type: "order_accepted",
      title: "Order Accepted",
      message: `Your order #${order.orderNumber} has been accepted and will be ready in approximately ${estimatedTime} minutes`,
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        estimatedTime,
      },
      priority: "high",
    });

    successResponse(res, {
      statusCode: 200,
      message: "Order accepted successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Reject order (Admin)
 * @ROUTE /api/v1/orders/:id/reject
 * @method PUT
 * @access private/admin
 */
const rejectOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      throw createError(400, "Rejection reason is required");
    }

    const order = await Order.findById(id).populate("user", "name email");

    if (!order) {
      throw createError(404, "Order not found");
    }

    if (order.status !== "pending") {
      throw createError(400, "Can only reject pending orders");
    }

    order.status = "rejected";
    order.rejectionReason = reason;
    order.statusHistory.push({
      status: "rejected",
      timestamp: new Date(),
      updatedBy: req.user._id,
    });

    await order.save();

    // Send real-time notification
    const io = req.app.get("io");
    if (io) {
      io.to(`user_${order.user._id}`).emit("order_rejected", {
        orderId: order._id,
        orderNumber: order.orderNumber,
        reason,
      });
    }

    // Create notification
    await Notification.create({
      user: order.user._id,
      type: "order_cancelled",
      title: "Order Rejected",
      message: `Sorry, your order #${order.orderNumber} has been rejected. Reason: ${reason}`,
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        reason,
      },
      priority: "urgent",
    });

    successResponse(res, {
      statusCode: 200,
      message: "Order rejected",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get receipt preview (both kitchen and customer)
 * @ROUTE /api/v1/orders/:id/receipt-preview
 * @method GET
 * @access private/admin
 */
const getReceiptPreview = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Get dynamic restaurant info from store
    const restaurantInfo = await getRestaurantInfo();

    const kitchenReceipt = generateKitchenReceipt(order);
    const customerReceipt = generateCustomerReceipt(order, restaurantInfo);

    successResponse(res, {
      statusCode: 200,
      message: "Receipt preview generated successfully",
      payload: {
        kitchenReceipt,
        customerReceipt,
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          status: order.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Print customer receipt
 * @ROUTE /api/v1/orders/:id/print-receipt
 * @method POST
 * @access private/admin
 */
const printReceipt = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type } = req.body; // "kitchen" or "customer"

    const order = await Order.findById(id);

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Get dynamic restaurant info from store
    const restaurantInfo = await getRestaurantInfo();

    if (type === "kitchen") {
      const kitchenReceipt = generateKitchenReceipt(order);
      await printToThermalPrinter(kitchenReceipt, "kitchen_printer");
      order.printStatus.kitchenPrinted = true;
    } else {
      const customerReceipt = generateCustomerReceipt(order, restaurantInfo);
      await printToThermalPrinter(customerReceipt, "customer_printer");
      order.printStatus.receiptPrinted = true;
    }

    await order.save();

    successResponse(res, {
      statusCode: 200,
      message: "Receipt printed successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Assign delivery staff to order
 * @ROUTE /api/v1/orders/:id/assign-delivery
 * @method PUT
 * @access private/admin
 */
const assignDeliveryStaff = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { deliveryStaffId } = req.body;

    if (!deliveryStaffId) {
      throw createError(400, "Delivery staff ID is required");
    }

    const order = await Order.findById(id);

    if (!order) {
      throw createError(404, "Order not found");
    }

    if (order.deliveryInfo.type !== "delivery") {
      throw createError(400, "This order is not for delivery");
    }

    order.assignedTo.delivery = deliveryStaffId;
    await order.save();

    // Populate the delivery staff details
    await order.populate("assignedTo.delivery", "name email phone");

    // Notify delivery staff
    const io = req.app.get("io");
    if (io) {
      io.to(`delivery_${deliveryStaffId}`).emit("new_delivery_assignment", {
        orderId: order._id,
        orderNumber: order.orderNumber,
        deliveryAddress: order.deliveryInfo.address,
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "Delivery staff assigned successfully",
      payload: { order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get my delivery orders (Delivery Staff)
 * @ROUTE /api/v1/orders/my-deliveries
 * @method GET
 * @access private (delivery_staff)
 */
const getMyDeliveries = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status, limit = 100 } = req.query;

    console.log("📦 Fetching deliveries for user:", userId);

    const query = {
      "assignedTo.delivery": userId,
    };

    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate("user", "name email")
      .populate("items.product", "name image")
      .populate("assignedTo.delivery", "name email phone");

    console.log("✅ Found deliveries:", orders.length);

    successResponse(res, {
      statusCode: 200,
      message: "My deliveries fetched successfully",
      payload: { orders },
    });
  } catch (error) {
    console.error("❌ Error fetching deliveries:", error);
    next(error);
  }
};

/**
 * @DESC Delete order (Admin only)
 * @ROUTE /api/v1/orders/:id
 * @method DELETE
 * @access private (admin)
 */
const deleteOrder = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Delete the order
    await Order.findByIdAndDelete(id);

    // Optionally: Delete related notifications
    await Notification.deleteMany({ order: id });

    // Emit socket event for real-time update
    const io = getIO(req);
    if (io) {
      io.to("admin_room").emit("order_deleted", { orderId: id });
    }

    successResponse(res, {
      statusCode: 200,
      message: "Order deleted successfully",
      payload: { orderId: id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  getMyDeliveries,
  updateOrderStatus,
  updatePaymentStatus,
  cancelOrder,
  acceptOrder,
  rejectOrder,
  getReceiptPreview,
  printReceipt,
  assignDeliveryStaff,
  deleteOrder,
};
