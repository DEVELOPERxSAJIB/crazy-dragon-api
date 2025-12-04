const createError = require("http-errors");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Notification = require("../models/Notification");
const { successResponse } = require("./responseController");
const { getIO, emitNewOrder } = require("../utils/socketManager");
require("dotenv").config({ quiet: true });

// Initialize Stripe
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

/**
 * @DESC Create payment intent for Stripe
 * @ROUTE /api/v1/payment/create-intent
 * @method POST
 * @access private
 */
const createPaymentIntent = async (req, res, next) => {
  try {
    const { orderId, paymentMethod } = req.body;

    if (!orderId) {
      throw createError(400, "Order ID is required");
    }

    // Find order
    const order = await Order.findById(orderId);

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Check if order belongs to user
    if (order.user.toString() !== req.user._id.toString()) {
      throw createError(403, "Not authorized to pay for this order");
    }

    // Check if already paid
    if (order.payment.status === "paid") {
      throw createError(400, "Order already paid");
    }

    // Convert amount to cents (Stripe uses smallest currency unit)
    const amount = Math.round(order.pricing.total * 100);

    // Payment method types based on selected method
    const paymentMethodTypes = [];
    if (paymentMethod === "ideal") {
      paymentMethodTypes.push("ideal");
    } else if (paymentMethod === "card") {
      paymentMethodTypes.push("card");
    } else {
      paymentMethodTypes.push("card", "ideal");
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "eur",
      payment_method_types: paymentMethodTypes,
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        userId: req.user._id.toString(),
      },
      description: `Order ${order.orderNumber}`,
      receipt_email: order.customerInfo.email,
    });

    // Update order with payment intent ID
    order.payment.stripePaymentIntentId = paymentIntent.id;
    await order.save();

    successResponse(res, {
      statusCode: 200,
      message: "Payment intent created successfully",
      payload: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Confirm payment (webhook or manual)
 * @ROUTE /api/v1/payment/confirm
 * @method POST
 * @access private
 */
const confirmPayment = async (req, res, next) => {
  try {
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      throw createError(400, "Payment Intent ID is required");
    }

    // Retrieve payment intent from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (!paymentIntent) {
      throw createError(404, "Payment intent not found");
    }

    // Find order
    const order = await Order.findOne({
      "payment.stripePaymentIntentId": paymentIntentId,
    });

    if (!order) {
      throw createError(404, "Order not found for this payment");
    }

    // Update order payment status
    if (paymentIntent.status === "succeeded") {
      // Check if order was already processed to avoid duplicates
      const wasAlreadyPaid = order.payment.status === "paid";

      order.payment.status = "paid";
      order.payment.paidAt = new Date();
      order.payment.transactionId = paymentIntent.id;
      order.status = "confirmed";

      // Store payment method details
      if (paymentIntent.payment_method) {
        order.payment.stripePaymentMethodId = paymentIntent.payment_method;
      }

      await order.save();

      // Only send notifications and clear cart if this is the first time processing
      if (!wasAlreadyPaid) {
        // Clear the user's cart after successful payment
        const cart = await Cart.findOne({ user: order.user });
        if (cart) {
          cart.items = [];
          await cart.save();
        }

        // Send real-time notification to admin/kitchen after payment success
        const io = getIO(req);
        if (io) {
          // Populate order for real-time update
          const populatedOrder = await Order.findById(order._id)
            .populate("user", "name email")
            .populate("items.product", "name price");

          // Use centralized socket manager for consistent event handling
          emitNewOrder(io, populatedOrder);
        }

        // Create notification for user about successful payment
        await Notification.create({
          user: order.user,
          type: "payment_success",
          title: "Payment Successful",
          message: `Your payment for order #${order.orderNumber} was successful`,
          data: {
            orderId: order._id,
            orderNumber: order.orderNumber,
            total: order.pricing.total,
          },
          priority: "high",
        });
      }

      successResponse(res, {
        statusCode: 200,
        message: "Payment confirmed successfully",
        payload: { order },
      });
    } else if (paymentIntent.status === "requires_payment_method") {
      throw createError(400, "Payment requires payment method");
    } else if (paymentIntent.status === "canceled") {
      order.payment.status = "failed";
      await order.save();
      throw createError(400, "Payment was cancelled");
    } else {
      throw createError(400, `Payment status: ${paymentIntent.status}`);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Stripe webhook handler
 * @ROUTE /api/v1/payment/webhook
 * @method POST
 * @access public (Stripe)
 */
const handleStripeWebhook = async (req, res, next) => {
  const sig = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        const paymentIntent = event.data.object;

        // Find and update order
        const order = await Order.findOne({
          "payment.stripePaymentIntentId": paymentIntent.id,
        });

        if (order) {
          // Check if order was already processed to avoid duplicates
          const wasAlreadyPaid = order.payment.status === "paid";

          order.payment.status = "paid";
          order.payment.paidAt = new Date();
          order.payment.transactionId = paymentIntent.id;
          order.status = "confirmed";

          if (paymentIntent.payment_method) {
            order.payment.stripePaymentMethodId = paymentIntent.payment_method;
          }

          await order.save();

          // Only send notifications if this is the first time processing (webhook arrived first)
          if (!wasAlreadyPaid) {
            // Clear the user's cart after successful payment
            const cart = await Cart.findOne({ user: order.user });
            if (cart) {
              cart.items = [];
              await cart.save();
            }

            // Send real-time notification to admin/kitchen after payment success (via webhook)
            const io = getIO(req);
            if (io) {
              // Populate order for real-time update
              const populatedOrder = await Order.findById(order._id)
                .populate("user", "name email")
                .populate("items.product", "name price");

              // Use centralized socket manager for consistent event handling
              emitNewOrder(io, populatedOrder);
            }

            // Create notification for user about successful payment
            await Notification.create({
              user: order.user,
              type: "payment_success",
              title: "Payment Successful",
              message: `Your payment for order #${order.orderNumber} was successful`,
              data: {
                orderId: order._id,
                orderNumber: order.orderNumber,
                total: order.pricing.total,
              },
              priority: "high",
            });

            console.log(
              `Order ${order.orderNumber} payment confirmed via webhook`
            );
          } else {
            console.log(
              `Order ${order.orderNumber} payment already processed (webhook duplicate)`
            );
          }
        }
        break;

      case "payment_intent.payment_failed":
        const failedPayment = event.data.object;

        const failedOrder = await Order.findOne({
          "payment.stripePaymentIntentId": failedPayment.id,
        });

        if (failedOrder) {
          failedOrder.payment.status = "failed";
          await failedOrder.save();
          console.log(`Order ${failedOrder.orderNumber} payment failed`);
        }
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    res.status(500).json({ error: "Webhook processing failed" });
  }
};

/**
 * @DESC Get payment methods (for saved cards, etc.)
 * @ROUTE /api/v1/payment/methods
 * @method GET
 * @access private
 */
const getPaymentMethods = async (req, res, next) => {
  try {
    // Return available payment methods
    const methods = [
      {
        id: "ideal",
        name: "iDEAL",
        type: "bank",
        description: "Pay with your Dutch bank account",
        icon: "🏦",
      },
      {
        id: "card",
        name: "Credit or Debit Card",
        type: "card",
        description: "Pay with Visa, Mastercard, or Amex",
        icon: "💳",
      },
    ];

    successResponse(res, {
      statusCode: 200,
      message: "Payment methods fetched successfully",
      payload: { methods },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Create refund
 * @ROUTE /api/v1/payment/refund
 * @method POST
 * @access private/admin
 */
const createRefund = async (req, res, next) => {
  try {
    const { orderId, amount, reason } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      throw createError(404, "Order not found");
    }

    if (order.payment.status !== "paid") {
      throw createError(400, "Order is not paid, cannot refund");
    }

    if (!order.payment.stripePaymentIntentId) {
      throw createError(400, "No payment intent found for this order");
    }

    // Create refund in Stripe
    const refund = await stripe.refunds.create({
      payment_intent: order.payment.stripePaymentIntentId,
      amount: amount ? Math.round(amount * 100) : undefined, // Partial or full refund
      reason: reason || "requested_by_customer",
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
      },
    });

    // Update order
    order.payment.status = "refunded";
    order.status = "cancelled";
    order.cancelReason = reason || "Refunded";

    await order.save();

    successResponse(res, {
      statusCode: 200,
      message: "Refund processed successfully",
      payload: { order, refund },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  handleStripeWebhook,
  getPaymentMethods,
  createRefund,
};
