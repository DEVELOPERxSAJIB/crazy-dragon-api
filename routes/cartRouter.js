const express = require("express");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require("../controller/cartController");
const { isAuthenticatedUser } = require("../middleware/tokenVerifyed");

const cartRoute = express.Router();

// All cart routes require authentication
cartRoute.route("/").get(isAuthenticatedUser, getCart);
cartRoute.route("/add").post(isAuthenticatedUser, addToCart);
cartRoute.route("/update/:itemId").put(isAuthenticatedUser, updateCartItem);
cartRoute.route("/remove/:itemId").delete(isAuthenticatedUser, removeFromCart);
cartRoute.route("/clear").delete(isAuthenticatedUser, clearCart);

module.exports = cartRoute;
