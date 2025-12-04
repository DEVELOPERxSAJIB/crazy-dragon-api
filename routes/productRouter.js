const express = require("express");
const {
  getAllProducts,
  getProductById,
  getProductsByCategory,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  toggleProductStatus,
  toggleCategoryStatus,
} = require("../controller/productController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");
const { isAdmin } = require("../middleware/isAdmin");
const upload = require("../middleware/upload");

const productRoute = express.Router();

// Public routes
productRoute.route("/products").get(getAllProducts);
productRoute.route("/products/:identifier").get(getProductById);
productRoute.route("/products/category/:slug").get(getProductsByCategory);
productRoute.route("/categories").get(getAllCategories);

// Admin routes (requires authentication and admin role)
productRoute
  .route("/admin/products")
  .post(isAuthenticatedUser, isAdmin, upload.single("image"), createProduct);

productRoute
  .route("/admin/products/:id")
  .put(isAuthenticatedUser, isAdmin, upload.single("image"), updateProduct)
  .delete(isAuthenticatedUser, isAdmin, deleteProduct);

productRoute
  .route("/admin/categories")
  .post(isAuthenticatedUser, isAdmin, createCategory);

productRoute
  .route("/admin/categories/:id")
  .put(isAuthenticatedUser, isAdmin, updateCategory)
  .delete(isAuthenticatedUser, isAdmin, deleteCategory);

// Toggle status routes
productRoute
  .route("/admin/products/:id/toggle-status")
  .patch(isAuthenticatedUser, isAdmin, toggleProductStatus);

productRoute
  .route("/admin/categories/:id/toggle-status")
  .patch(isAuthenticatedUser, isAdmin, toggleCategoryStatus);

module.exports = productRoute;
