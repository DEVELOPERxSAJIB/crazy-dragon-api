const express = require("express");
const router = express.Router();
const {
  getAllStores,
  getStore,
  findNearestStore,
  findStoresInRange,
  validateDelivery,
  createStore,
  updateStore,
  deleteStore,
  toggleStoreStatus,
} = require("../controller/storeController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");
const { isAdmin } = require("../middleware/isAdmin");

// Public routes
router.get("/", getAllStores);
router.get("/:id", getStore);
router.post("/nearest", findNearestStore);
router.post("/in-range", findStoresInRange);
router.post("/validate-delivery", validateDelivery);

// Admin routes
router.post("/", isAuthenticatedUser, isAdmin, createStore);
router.put("/:id", isAuthenticatedUser, isAdmin, updateStore);
router.delete("/:id", isAuthenticatedUser, isAdmin, deleteStore);
router.patch(
  "/:id/toggle-active",
  isAuthenticatedUser,
  isAdmin,
  toggleStoreStatus
);

module.exports = router;
