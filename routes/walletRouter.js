const express = require("express");
const {
  getWallet,
  getTransactions,
  addFunds,
  processRefund,
  payWithWallet,
  getAllWallets,
} = require("../controller/walletController");
const { isAuthenticatedUser, isAdmin } = require("../middleware/tokenVerifyed");

const router = express.Router();

// All routes require authentication
router.use(isAuthenticatedUser);

// User routes
router.get("/", getWallet);
router.get("/transactions", getTransactions);
router.post("/pay", payWithWallet);

// Admin routes
router.post("/add-funds", isAdmin, addFunds);
router.post("/refund", isAdmin, processRefund);
router.get("/all", isAdmin, getAllWallets);

module.exports = router;
