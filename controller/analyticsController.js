const createError = require("http-errors");
const Order = require("../models/Order");
const User = require("../models/User");
const Product = require("../models/Product");
const { successResponse } = require("./responseController");

/**
 * @DESC Get dashboard overview statistics
 * @ROUTE /api/v1/analytics/dashboard
 * @method GET
 * @access private/admin
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const { period = "today" } = req.query;

    let startDate, endDate;
    const now = new Date();

    switch (period) {
      case "today":
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      case "week":
        startDate = new Date(now.setDate(now.getDate() - 7));
        endDate = new Date();
        break;
      case "month":
        startDate = new Date(now.setDate(now.getDate() - 30));
        endDate = new Date();
        break;
      case "year":
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        endDate = new Date();
        break;
      default:
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
    }

    // Build base match query
    const baseMatch = {
      createdAt: { $gte: startDate, $lte: endDate },
    };

    // Total orders count and status breakdown
    const orderStats = await Order.aggregate([
      {
        $match: baseMatch,
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          revenue: { $sum: "$pricing.total" },
        },
      },
    ]);

    // Calculate total revenue
    const revenueMatch = {
      createdAt: { $gte: startDate, $lte: endDate },
      "payment.status": "paid",
    };

    const revenueStats = await Order.aggregate([
      {
        $match: revenueMatch,
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$pricing.total" },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: "$pricing.total" },
        },
      },
    ]);

    // Pending orders count
    const pendingOrders = await Order.countDocuments({
      status: { $in: ["pending", "accepted"] },
    });

    // Ongoing orders count
    const ongoingOrders = await Order.countDocuments({
      status: { $in: ["confirmed", "out_for_delivery"] },
    });

    // New users count
    const newUsersCount = await User.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      role: "user",
    });

    // Total users count
    const totalUsersCount = await User.countDocuments({ role: "user" });

    // Popular products
    const popularProducts = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          status: { $ne: "cancelled" },
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          totalOrders: { $sum: 1 },
          totalQuantity: { $sum: "$items.quantity" },
          totalRevenue: { $sum: "$items.subtotal" },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $project: {
          productId: "$_id",
          name: "$product.name",
          image: "$product.image",
          totalOrders: 1,
          totalQuantity: 1,
          totalRevenue: 1,
        },
      },
    ]);

    // Revenue trend (daily for last 7 days)
    const revenueTrend = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
          "payment.status": "paid",
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          revenue: { $sum: "$pricing.total" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    successResponse(res, {
      statusCode: 200,
      message: "Dashboard statistics fetched successfully",
      payload: {
        overview: {
          totalRevenue: revenueStats[0]?.totalRevenue || 0,
          totalOrders: revenueStats[0]?.totalOrders || 0,
          averageOrderValue: revenueStats[0]?.averageOrderValue || 0,
          pendingOrders,
          ongoingOrders,
          newUsers: newUsersCount,
          totalUsers: totalUsersCount,
        },
        ordersByStatus: orderStats,
        popularProducts,
        revenueTrend,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get sales report
 * @ROUTE /api/v1/analytics/sales
 * @method GET
 * @access private/admin
 */
const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate, groupBy = "day" } = req.query;

    if (!startDate || !endDate) {
      throw createError(400, "Start date and end date are required");
    }

    let dateFormat;
    switch (groupBy) {
      case "hour":
        dateFormat = "%Y-%m-%d %H:00";
        break;
      case "day":
        dateFormat = "%Y-%m-%d";
        break;
      case "month":
        dateFormat = "%Y-%m";
        break;
      case "year":
        dateFormat = "%Y";
        break;
      default:
        dateFormat = "%Y-%m-%d";
    }

    const salesData = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
          "payment.status": "paid",
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
          totalRevenue: { $sum: "$pricing.total" },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: "$pricing.total" },
          deliveryOrders: {
            $sum: {
              $cond: [{ $eq: ["$deliveryInfo.type", "delivery"] }, 1, 0],
            },
          },
          collectionOrders: {
            $sum: {
              $cond: [{ $eq: ["$deliveryInfo.type", "collection"] }, 1, 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Payment method breakdown
    const paymentMethodStats = await Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
          "payment.status": "paid",
        },
      },
      {
        $group: {
          _id: "$payment.method",
          count: { $sum: 1 },
          revenue: { $sum: "$pricing.total" },
        },
      },
    ]);

    successResponse(res, {
      statusCode: 200,
      message: "Sales report fetched successfully",
      payload: {
        salesData,
        paymentMethodStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get product performance report
 * @ROUTE /api/v1/analytics/products
 * @method GET
 * @access private/admin
 */
const getProductPerformance = async (req, res, next) => {
  try {
    const { startDate, endDate, categoryId, limit = 50 } = req.query;

    const matchStage = {
      status: { $ne: "cancelled" },
    };

    if (startDate && endDate) {
      matchStage.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const productStats = await Order.aggregate([
      { $match: matchStage },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          productName: { $first: "$items.name" },
          totalQuantitySold: { $sum: "$items.quantity" },
          totalRevenue: { $sum: "$items.subtotal" },
          totalOrders: { $sum: 1 },
          averagePrice: { $avg: "$items.price" },
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: parseInt(limit) },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "productDetails",
        },
      },
      {
        $unwind: { path: "$productDetails", preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          productId: "$_id",
          productName: { $ifNull: ["$productDetails.name", "$productName"] },
          category: "$productDetails.category",
          image: "$productDetails.image",
          totalQuantitySold: 1,
          totalRevenue: 1,
          totalOrders: 1,
          averagePrice: 1,
          stock: "$productDetails.stock",
          rating: "$productDetails.rating",
        },
      },
    ]);

    // If category filter is provided
    if (categoryId) {
      productStats = productStats.filter(
        (p) => p.category?.toString() === categoryId
      );
    }

    successResponse(res, {
      statusCode: 200,
      message: "Product performance report fetched successfully",
      payload: {
        products: productStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get customer insights
 * @ROUTE /api/v1/analytics/customers
 * @method GET
 * @access private/admin
 */
const getCustomerInsights = async (req, res, next) => {
  try {
    // Top customers by order count
    const topCustomers = await Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: "$user",
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: "$pricing.total" },
          averageOrderValue: { $avg: "$pricing.total" },
        },
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 20 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $project: {
          userId: "$_id",
          name: "$user.name",
          email: "$user.email",
          phone: "$user.phone",
          totalOrders: 1,
          totalSpent: 1,
          averageOrderValue: 1,
        },
      },
    ]);

    // Customer retention rate
    const retentionStats = await User.aggregate([
      { $match: { role: "user" } },
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "user",
          as: "orders",
        },
      },
      {
        $project: {
          orderCount: { $size: "$orders" },
        },
      },
      {
        $group: {
          _id: null,
          oneTimeCustomers: {
            $sum: { $cond: [{ $eq: ["$orderCount", 1] }, 1, 0] },
          },
          repeatCustomers: {
            $sum: { $cond: [{ $gt: ["$orderCount", 1] }, 1, 0] },
          },
          totalCustomers: { $sum: 1 },
        },
      },
    ]);

    successResponse(res, {
      statusCode: 200,
      message: "Customer insights fetched successfully",
      payload: {
        topCustomers,
        retentionStats: retentionStats[0] || {},
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get simple dashboard statistics for admin dashboard
 * @ROUTE /api/v1/analytics/dashboard-stats
 * @method GET
 * @access private/admin
 */
const getDashboardStatsSimple = async (req, res, next) => {
  try {
    // Get counts
    const totalUsers = await User.countDocuments({ role: "user" });
    const totalOrders = await Order.countDocuments();
    const totalProducts = await Product.countDocuments();

    // Get revenue
    const revenueResult = await Order.aggregate([
      {
        $match: {
          "payment.status": "paid",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$pricing.total" },
        },
      },
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    // Get order status counts
    const pendingOrders = await Order.countDocuments({
      status: { $in: ["pending", "accepted"] },
    });

    const completedOrders = await Order.countDocuments({
      status: "delivered",
    });

    const cancelledOrders = await Order.countDocuments({
      status: "cancelled",
    });

    successResponse(res, {
      statusCode: 200,
      message: "Dashboard statistics fetched successfully",
      payload: {
        totalUsers,
        totalOrders,
        totalRevenue,
        totalProducts,
        pendingOrders,
        completedOrders,
        cancelledOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get new orders count (for badge notification)
 * @ROUTE /api/v1/analytics/new-orders-count
 * @method GET
 * @access private/admin
 */
const getNewOrdersCount = async (req, res, next) => {
  try {
    // Count orders from last 1 hour as "new"
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const newOrdersCount = await Order.countDocuments({
      createdAt: { $gte: oneHourAgo },
      status: { $in: ["pending", "accepted"] },
    });

    // Also get total pending orders
    const pendingOrdersCount = await Order.countDocuments({
      status: { $in: ["pending", "accepted"] },
    });

    successResponse(res, {
      statusCode: 200,
      message: "New orders count fetched successfully",
      payload: {
        newOrdersCount,
        pendingOrdersCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDashboardStatsSimple,
  getSalesReport,
  getProductPerformance,
  getCustomerInsights,
  getNewOrdersCount,
};
