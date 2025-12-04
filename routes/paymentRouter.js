const express = require("express");
const {
  createPaymentIntent,
  confirmPayment,
  handleStripeWebhook,
  getPaymentMethods,
  createRefund,
} = require("../controller/paymentController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");
const { isAdmin } = require("../middleware/isAdmin");

const paymentRoute = express.Router();

// User routes
paymentRoute
  .route("/create-intent")
  .post(isAuthenticatedUser, createPaymentIntent);

paymentRoute.route("/confirm").post(isAuthenticatedUser, confirmPayment);

paymentRoute.route("/methods").get(getPaymentMethods);

// Webhook route (no authentication - Stripe verifies via signature)
paymentRoute
  .route("/webhook")
  .post(express.raw({ type: "application/json" }), handleStripeWebhook);

// Admin routes
paymentRoute.route("/refund").post(isAuthenticatedUser, isAdmin, createRefund);

module.exports = paymentRoute;
