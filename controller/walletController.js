const createError = require("http-errors");
const Wallet = require("../models/Wallet");
const Order = require("../models/Order");
const { successResponse } = require("./responseController");

/**
 * @DESC Get user wallet
 * @ROUTE /api/v1/wallet
 * @method GET
 * @access private
 */
const getWallet = async (req, res, next) => {
  try {
    let wallet = await Wallet.findOne({ user: req.user._id });

    // Create wallet if it doesn't exist
    if (!wallet) {
      wallet = await Wallet.create({
        user: req.user._id,
        balance: 0,
        transactions: [],
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "Wallet fetched successfully",
      payload: { wallet },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get wallet transactions
 * @ROUTE /api/v1/wallet/transactions
 * @method GET
 * @access private
 */
const getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, type } = req.query;

    const wallet = await Wallet.findOne({ user: req.user._id });

    if (!wallet) {
      throw createError(404, "Wallet not found");
    }

    let transactions = wallet.transactions;

    // Filter by type if provided
    if (type && ["credit", "debit"].includes(type)) {
      transactions = transactions.filter((t) => t.type === type);
    }

    // Sort by date (newest first)
    transactions.sort((a, b) => b.createdAt - a.createdAt);

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedTransactions = transactions.slice(startIndex, endIndex);

    successResponse(res, {
      statusCode: 200,
      message: "Transactions fetched successfully",
      payload: {
        transactions: paginatedTransactions,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(transactions.length / limit),
          totalTransactions: transactions.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Add funds to wallet (Admin only - for manual credits)
 * @ROUTE /api/v1/wallet/add-funds
 * @method POST
 * @access private/admin
 */
const addFunds = async (req, res, next) => {
  try {
    const { userId, amount, description } = req.body;

    if (!userId || !amount || amount <= 0) {
      throw createError(400, "User ID and valid amount are required");
    }

    let wallet = await Wallet.findOne({ user: userId });

    if (!wallet) {
      wallet = await Wallet.create({
        user: userId,
        balance: 0,
        transactions: [],
      });
    }

    await wallet.addCredit(
      amount,
      description || "Manual credit by admin",
      null,
      `ADMIN_${Date.now()}`
    );

    successResponse(res, {
      statusCode: 200,
      message: "Funds added successfully",
      payload: { wallet },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Process refund to wallet
 * @ROUTE /api/v1/wallet/refund
 * @method POST
 * @access private/admin
 */
const processRefund = async (req, res, next) => {
  try {
    const { orderId, amount, reason } = req.body;

    if (!orderId || !amount || amount <= 0) {
      throw createError(400, "Order ID and valid amount are required");
    }

    const order = await Order.findById(orderId);

    if (!order) {
      throw createError(404, "Order not found");
    }

    // Check if already refunded
    if (order.refund && order.refund.status === "completed") {
      throw createError(400, "Order has already been refunded");
    }

    // Get or create user wallet
    let wallet = await Wallet.findOne({ user: order.user });

    if (!wallet) {
      wallet = await Wallet.create({
        user: order.user,
        balance: 0,
        transactions: [],
      });
    }

    // Add refund to wallet
    const refundId = `REFUND_${order.orderNumber}_${Date.now()}`;
    await wallet.addCredit(
      amount,
      reason || `Refund for order ${order.orderNumber}`,
      order._id,
      refundId
    );

    // Update order refund status
    order.refund = {
      status: "completed",
      amount,
      reason: reason || "Order refunded",
      processedAt: new Date(),
      refundId,
    };
    await order.save();

    // Send notification to user
    const io = req.app.get("io");
    if (io) {
      io.to(`user_${order.user}`).emit("refund_processed", {
        orderId: order._id,
        orderNumber: order.orderNumber,
        amount,
        message: `Refund of €${amount.toFixed(
          2
        )} has been credited to your wallet`,
      });

      // Create notification
      const Notification = require("../models/Notification");
      await Notification.create({
        user: order.user,
        type: "refund_processed",
        title: "Refund Processed",
        message: `Your refund of €${amount.toFixed(2)} for order ${
          order.orderNumber
        } has been credited to your wallet`,
        data: {
          orderId: order._id,
          orderNumber: order.orderNumber,
          amount,
          refundId,
        },
        priority: "high",
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "Refund processed successfully",
      payload: {
        order,
        wallet,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Use wallet balance for order payment
 * @ROUTE /api/v1/wallet/pay
 * @method POST
 * @access private
 */
const payWithWallet = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      throw createError(400, "Order ID is required");
    }

    const order = await Order.findById(orderId);

    if (!order) {
      throw createError(404, "Order not found");
    }

    if (order.user.toString() !== req.user._id.toString()) {
      throw createError(403, "You are not authorized to pay for this order");
    }

    if (order.payment.status === "paid") {
      throw createError(400, "Order is already paid");
    }

    const wallet = await Wallet.findOne({ user: req.user._id });

    if (!wallet) {
      throw createError(404, "Wallet not found");
    }

    if (wallet.balance < order.pricing.total) {
      throw createError(400, "Insufficient wallet balance");
    }

    // Deduct from wallet
    await wallet.deduct(
      order.pricing.total,
      `Payment for order ${order.orderNumber}`,
      order._id,
      `PAY_${order.orderNumber}_${Date.now()}`
    );

    // Update order payment status
    order.payment.status = "paid";
    order.payment.method = "wallet";
    order.payment.paidAt = new Date();
    order.status = "confirmed";
    await order.save();

    successResponse(res, {
      statusCode: 200,
      message: "Payment successful",
      payload: {
        order,
        wallet,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get all wallets (Admin only)
 * @ROUTE /api/v1/wallet/all
 * @method GET
 * @access private/admin
 */
const getAllWallets = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, minBalance, maxBalance } = req.query;

    const query = {};

    if (minBalance) {
      query.balance = { $gte: parseFloat(minBalance) };
    }

    if (maxBalance) {
      query.balance = { ...query.balance, $lte: parseFloat(maxBalance) };
    }

    const wallets = await Wallet.find(query)
      .populate("user", "name email phone")
      .sort({ balance: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const totalWallets = await Wallet.countDocuments(query);

    // Calculate total balance across all wallets
    const totalBalanceStats = await Wallet.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalBalance: { $sum: "$balance" },
          avgBalance: { $avg: "$balance" },
        },
      },
    ]);

    successResponse(res, {
      statusCode: 200,
      message: "Wallets fetched successfully",
      payload: {
        wallets,
        stats: totalBalanceStats[0] || { totalBalance: 0, avgBalance: 0 },
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalWallets / limit),
          totalWallets,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWallet,
  getTransactions,
  addFunds,
  processRefund,
  payWithWallet,
  getAllWallets,
};
