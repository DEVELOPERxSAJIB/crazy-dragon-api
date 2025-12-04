const express = require("express");
const {
  getDashboardStats,
  getDashboardStatsSimple,
  getSalesReport,
  getProductPerformance,
  getCustomerInsights,
  getNewOrdersCount,
} = require("../controller/analyticsController");
const { isAuthenticatedUser, isAdmin } = require("../middleware/tokenVerifyed");

const router = express.Router();

// All routes require authentication and admin access
router.use(isAuthenticatedUser);
router.use(isAdmin);

// Simple dashboard stats for frontend
router.get("/dashboard-stats", getDashboardStatsSimple);

// New orders count (for badge notification)
router.get("/new-orders-count", getNewOrdersCount);

// Detailed dashboard stats
router.get("/dashboard", getDashboardStats);

router.get("/sales", getSalesReport);
router.get("/products", getProductPerformance);
router.get("/customers", getCustomerInsights);

module.exports = router;
