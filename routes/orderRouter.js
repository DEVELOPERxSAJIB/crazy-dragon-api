const express = require("express");
const {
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
} = require("../controller/orderController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");
const { isAdmin } = require("../middleware/isAdmin");

const orderRoute = express.Router();

// User routes (require authentication)
orderRoute.route("/").post(isAuthenticatedUser, createOrder);
orderRoute.route("/orders").get(isAuthenticatedUser, getMyOrders);
orderRoute.route("/my-deliveries").get(isAuthenticatedUser, getMyDeliveries);
orderRoute.route("/:id/cancel").put(isAuthenticatedUser, cancelOrder);

// Admin routes
orderRoute.route("/all/orders").get(isAuthenticatedUser, isAdmin, getAllOrders);
orderRoute.route("/:id/status").put(isAuthenticatedUser, updateOrderStatus); // Allow delivery staff (with restrictions in controller)
orderRoute.route("/:id/payment").put(isAuthenticatedUser, updatePaymentStatus);
orderRoute.route("/:id/accept").put(isAuthenticatedUser, isAdmin, acceptOrder);
orderRoute.route("/:id/reject").put(isAuthenticatedUser, isAdmin, rejectOrder);
orderRoute
  .route("/:id/receipt-preview")
  .get(isAuthenticatedUser, isAdmin, getReceiptPreview);
orderRoute
  .route("/:id/print-receipt")
  .post(isAuthenticatedUser, isAdmin, printReceipt);
orderRoute
  .route("/:id/assign-delivery")
  .put(isAuthenticatedUser, isAdmin, assignDeliveryStaff);
orderRoute
  .route("/:id")
  .get(isAuthenticatedUser, getOrderById)
  .delete(isAuthenticatedUser, isAdmin, deleteOrder);

module.exports = orderRoute;
