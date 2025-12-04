const createError = require("http-errors");
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { successResponse } = require("./responseController");

/**
 * @DESC Create product review
 * @ROUTE /api/v1/reviews
 * @method POST
 * @access private
 */
const createReview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { product, productId, orderId, rating, comment, images } = req.body;

    // Support both 'product' and 'productId' field names
    const finalProductId = product || productId;

    if (!finalProductId || !rating || !comment) {
      throw createError(400, "Product, rating and comment are required");
    }

    // Check if product exists
    const productDoc = await Product.findById(finalProductId);
    if (!productDoc) {
      throw createError(404, "Product not found");
    }

    let isVerifiedPurchase = false;
    let finalOrderId = orderId;

    // If orderId provided, verify the purchase
    if (orderId) {
      const order = await Order.findOne({
        _id: orderId,
        user: userId,
        status: "delivered",
      });

      if (order) {
        const orderItem = order.items.find(
          (item) => item.product.toString() === finalProductId
        );
        if (orderItem) {
          isVerifiedPurchase = true;
        } else {
          finalOrderId = null; // Product wasn't in this order
        }
      } else {
        finalOrderId = null; // Order not found or not delivered
      }
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({
      user: userId,
      product: finalProductId,
    });

    if (existingReview) {
      throw createError(400, "You have already reviewed this product");
    }

    // Create review
    const reviewData = {
      user: userId,
      product: finalProductId,
      rating,
      comment,
      isVerifiedPurchase,
      isActive: true, // Explicitly set to active
    };

    if (finalOrderId) {
      reviewData.order = finalOrderId;
    }

    if (images && images.length > 0) {
      reviewData.images = images;
    }

    const review = await Review.create(reviewData);
    console.log(
      "Created review:",
      review._id,
      "isActive:",
      review.isActive,
      "rating:",
      review.rating
    );

    // Update product rating
    await updateProductRating(finalProductId);

    // Populate user info
    const populatedReview = await Review.findById(review._id).populate(
      "user",
      "name avatar"
    );

    successResponse(res, {
      statusCode: 201,
      message: "Review submitted successfully",
      payload: { review: populatedReview },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get product reviews
 * @ROUTE /api/v1/reviews/product/:productId
 * @method GET
 * @access public
 */
const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { limit = 10, page = 1, sort = "recent" } = req.query;

    let sortOption = {};
    if (sort === "recent") sortOption.createdAt = -1;
    else if (sort === "oldest") sortOption.createdAt = 1;
    else if (sort === "highest") sortOption.rating = -1;
    else if (sort === "lowest") sortOption.rating = 1;
    else if (sort === "helpful") sortOption.helpfulCount = -1;

    const skip = (page - 1) * limit;

    const reviews = await Review.find({ product: productId, isActive: true })
      .populate("user", "name avatar")
      .populate("response.respondedBy", "name role")
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Review.countDocuments({
      product: productId,
      isActive: true,
    });

    // Get rating distribution (only active reviews)
    const ratingStats = await Review.aggregate([
      {
        $match: {
          product: new mongoose.Types.ObjectId(productId),
          isActive: true,
        },
      },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
    ]);

    const averageRating = await Review.aggregate([
      {
        $match: {
          product: new mongoose.Types.ObjectId(productId),
          isActive: true,
        },
      },
      {
        $group: {
          _id: null,
          average: { $avg: "$rating" },
        },
      },
    ]);

    successResponse(res, {
      statusCode: 200,
      message: "Reviews fetched successfully",
      payload: {
        reviews,
        stats: {
          averageRating: averageRating[0]?.average || 0,
          totalReviews: total,
          ratingDistribution: ratingStats,
        },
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
 * @DESC Get user's reviews
 * @ROUTE /api/v1/reviews/my-reviews
 * @method GET
 * @access private
 */
const getMyReviews = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { limit = 10, page = 1 } = req.query;

    const skip = (page - 1) * limit;

    const reviews = await Review.find({ user: userId })
      .populate("product", "name image price")
      .populate("order", "orderNumber createdAt")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Review.countDocuments({ user: userId });

    successResponse(res, {
      statusCode: 200,
      message: "Your reviews fetched successfully",
      payload: {
        reviews,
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
 * @DESC Update review
 * @ROUTE /api/v1/reviews/:id
 * @method PUT
 * @access private
 */
const updateReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { rating, comment, images } = req.body;

    const review = await Review.findOne({ _id: id, user: userId });

    if (!review) {
      throw createError(
        404,
        "Review not found or you don't have permission to update it"
      );
    }

    if (rating) review.rating = rating;
    if (comment) review.comment = comment;
    if (images !== undefined) review.images = images;

    await review.save();

    // Update product rating
    await updateProductRating(review.product);

    // Populate review before sending
    const populatedReview = await Review.findById(review._id)
      .populate("user", "name avatar")
      .populate("product", "name image");

    successResponse(res, {
      statusCode: 200,
      message: "Review updated successfully",
      payload: { review: populatedReview },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Delete review
 * @ROUTE /api/v1/reviews/:id
 * @method DELETE
 * @access private
 */
const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const review = await Review.findOne({ _id: id, user: userId });

    if (!review) {
      throw createError(404, "Review not found");
    }

    const productId = review.product;
    await review.remove();

    // Update product rating
    await updateProductRating(productId);

    successResponse(res, {
      statusCode: 200,
      message: "Review deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get all reviews (admin)
 * @ROUTE /api/v1/reviews/admin/all
 * @method GET
 * @access private/admin
 */
const getAllReviews = async (req, res, next) => {
  try {
    const { limit = 20, page = 1, sort = "recent", status, search } = req.query;

    let sortOption = {};
    if (sort === "recent") sortOption.createdAt = -1;
    else if (sort === "oldest") sortOption.createdAt = 1;
    else if (sort === "highest") sortOption.rating = -1;
    else if (sort === "lowest") sortOption.rating = 1;

    const skip = (page - 1) * limit;

    let query = {};
    if (status) {
      query.isActive = status === "active";
    }

    // Support search by product name or product id
    if (search) {
      const productIds = [];
      // If search looks like an ObjectId, include it
      if (mongoose.Types.ObjectId.isValid(search)) {
        productIds.push(search);
      }

      // Also search product names (case-insensitive)
      const matchedProducts = await Product.find({
        name: { $regex: search, $options: "i" },
      })
        .select("_id")
        .limit(100);

      matchedProducts.forEach((p) => productIds.push(p._id));

      if (productIds.length > 0) {
        query.product = { $in: productIds };
      } else {
        // No products matched the search — return empty result
        return successResponse(res, {
          statusCode: 200,
          message: "All reviews fetched successfully",
          payload: {
            reviews: [],
            pagination: {
              total: 0,
              page: parseInt(page),
              pages: 0,
              limit: parseInt(limit),
            },
          },
        });
      }
    }

    const reviews = await Review.find(query)
      .populate("user", "name email avatar")
      .populate("product", "name image price")
      .populate("response.respondedBy", "name role")
      .sort(sortOption)
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Review.countDocuments(query);

    successResponse(res, {
      statusCode: 200,
      message: "All reviews fetched successfully",
      payload: {
        reviews,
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
 * @DESC Toggle review active status (admin)
 * @ROUTE /api/v1/reviews/:id/toggle-status
 * @method PATCH
 * @access private/admin
 */
const toggleReviewStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);

    if (!review) {
      throw createError(404, "Review not found");
    }

    review.isActive = !review.isActive;
    await review.save();

    // Update product rating if deactivated
    await updateProductRating(review.product);

    successResponse(res, {
      statusCode: 200,
      message: `Review ${
        review.isActive ? "activated" : "deactivated"
      } successfully`,
      payload: { review },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Delete review (admin)
 * @ROUTE /api/v1/reviews/admin/:id
 * @method DELETE
 * @access private/admin
 */
const adminDeleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);

    if (!review) {
      throw createError(404, "Review not found");
    }

    const productId = review.product;
    await review.deleteOne();

    // Update product rating
    await updateProductRating(productId);

    successResponse(res, {
      statusCode: 200,
      message: "Review deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Add admin response to review
 * @ROUTE /api/v1/reviews/:id/respond
 * @method PUT
 * @access private/admin
 */
const respondToReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    const adminId = req.user._id;

    if (!comment) {
      throw createError(400, "Response comment is required");
    }

    const review = await Review.findById(id);

    if (!review) {
      throw createError(404, "Review not found");
    }

    review.response = {
      comment,
      respondedBy: adminId,
      respondedAt: new Date(),
    };

    await review.save();

    const populatedReview = await Review.findById(id)
      .populate("user", "name avatar")
      .populate("response.respondedBy", "name role");

    successResponse(res, {
      statusCode: 200,
      message: "Response added successfully",
      payload: { review: populatedReview },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper function to update product rating
 */
const updateProductRating = async (productId) => {
  try {
    console.log("Updating rating for product:", productId);

    const stats = await Review.aggregate([
      {
        $match: {
          product: new mongoose.Types.ObjectId(productId),
          isActive: true, // Only count active reviews
        },
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          numReviews: { $sum: 1 },
        },
      },
    ]);

    console.log("Rating stats:", stats);

    if (stats.length > 0) {
      const updatedProduct = await Product.findByIdAndUpdate(
        productId,
        {
          rating: Math.round(stats[0].averageRating * 10) / 10,
          numReviews: stats[0].numReviews,
        },
        { new: true }
      );
      console.log(
        "Updated product rating:",
        updatedProduct?.rating,
        "numReviews:",
        updatedProduct?.numReviews
      );
    } else {
      const updatedProduct = await Product.findByIdAndUpdate(
        productId,
        {
          rating: 0,
          numReviews: 0,
        },
        { new: true }
      );
      console.log("Reset product rating to 0");
    }
  } catch (error) {
    console.error("Error updating product rating:", error);
  }
};

/**
 * @DESC Get review by product ID and user ID (for dashboard)
 * @ROUTE /api/v1/reviews/find
 * @method POST
 * @access private
 */
const findReviewByProductAndUser = async (req, res, next) => {
  try {
    const { productId, userId } = req.body;

    if (!productId || !userId) {
      throw createError(400, "Product ID and User ID are required");
    }

    const review = await Review.findOne({ product: productId, user: userId })
      .populate("user", "name avatar email")
      .populate("product", "name image price")
      .populate("response.respondedBy", "name role");

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "No review found for this product by this user",
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "Review found successfully",
      payload: { review },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update review by admin (any review)
 * @ROUTE /api/v1/reviews/admin/:id
 * @method PUT
 * @access private/admin
 */
const adminUpdateReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment, isActive, images } = req.body;

    const review = await Review.findById(id);

    if (!review) {
      throw createError(404, "Review not found");
    }

    if (rating) review.rating = rating;
    if (comment) review.comment = comment;
    if (isActive !== undefined) review.isActive = isActive;
    if (images !== undefined) review.images = images;

    await review.save();

    // Update product rating
    await updateProductRating(review.product);

    // Populate review before sending
    const populatedReview = await Review.findById(review._id)
      .populate("user", "name avatar email")
      .populate("product", "name image price");

    successResponse(res, {
      statusCode: 200,
      message: "Review updated successfully",
      payload: { review: populatedReview },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
