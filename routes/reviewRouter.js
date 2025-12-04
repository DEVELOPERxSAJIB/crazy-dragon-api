const express = require("express");
const {
  createReview,
  getProductReviews,
  getMyReviews,
  updateReview,
  deleteReview,
  respondToReview,
  getAllReviews,
  toggleReviewStatus,
  adminDeleteReview,
  findReviewByProductAndUser,
  adminUpdateReview,
} = require("../controller/reviewController");
const { isAuthenticatedUser, isAdmin } = require("../middleware/tokenVerifyed");

const router = express.Router();

// Public routes
router.get("/product/:productId", getProductReviews);

// Private routes (authenticated users)
router.post("/", isAuthenticatedUser, createReview);
router.get("/my-reviews", isAuthenticatedUser, getMyReviews);
router.put("/:id", isAuthenticatedUser, updateReview);
router.delete("/:id", isAuthenticatedUser, deleteReview);

// Admin routes
router.get("/admin/all", isAuthenticatedUser, isAdmin, getAllReviews);
router.post("/find", isAuthenticatedUser, findReviewByProductAndUser); // Find review by product and user
router.put("/admin/:id", isAuthenticatedUser, isAdmin, adminUpdateReview); // Admin update any review
router.patch(
  "/:id/toggle-status",
  isAuthenticatedUser,
  isAdmin,
  toggleReviewStatus
);
router.delete("/admin/:id", isAuthenticatedUser, isAdmin, adminDeleteReview);
router.post("/:id/respond", isAuthenticatedUser, isAdmin, respondToReview);

module.exports = router;
