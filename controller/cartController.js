const createError = require("http-errors");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Store = require("../models/Store");
const { successResponse } = require("./responseController");

/**
 * @DESC Get user cart
 * @ROUTE /api/v1/cart
 * @method GET
 * @access private
 */
const getCart = async (req, res, next) => {
  try {
    const userId = req.user._id;

    let cart = await Cart.findOne({ user: userId })
      .populate({
        path: "items.product",
        select: "name price image isAvailable category recommendedAddons",
        populate: [
          {
            path: "category",
            select: "name",
          },
          {
            path: "recommendedAddons",
            select: "name price image isAvailable",
          },
        ],
      })
      .populate({
        path: "items.selectedRecommendedAddons.product",
        select: "name price image isAvailable",
      });

    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }

    // Filter out items with null products (deleted products)
    const originalItemsLength = cart.items.length;
    cart.items = cart.items.filter((item) => item.product !== null);

    // Save cart if items were removed
    if (cart.items.length !== originalItemsLength) {
      await cart.save();
    }

    // Get store settings for tax and service fee
    const store = await Store.findOne({ isActive: true });
    const serviceFee = store?.deliverySettings?.serviceFee || 0.5;
    const taxRate = store?.deliverySettings?.taxRate || 0;

    // Calculate tax
    const subtotal = cart.totalPrice || 0;
    const tax = (subtotal * taxRate) / 100;

    // Add itemCount and pricing details for frontend compatibility
    const cartData = cart.toObject();
    cartData.itemCount = cart.totalItems || 0;
    cartData.subtotal = subtotal;
    cartData.serviceFee = serviceFee;
    cartData.tax = parseFloat(tax.toFixed(2));
    cartData.taxRate = taxRate;

    successResponse(res, {
      statusCode: 200,
      message: "Cart fetched successfully",
      payload: { cart: cartData },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Add item to cart
 * @ROUTE /api/v1/cart/add
 * @method POST
 * @access private
 */
const addToCart = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      productId,
      quantity = 1,
      selectedRecommendedAddons = [],
      notes,
    } = req.body;

    if (!productId) {
      throw createError(400, "Product ID is required");
    }

    // Find product
    const product = await Product.findById(productId);
    if (!product) {
      throw createError(404, "Product not found");
    }

    if (!product.isAvailable) {
      throw createError(400, "Product is not available");
    }

    // Calculate subtotal
    let itemPrice = product.price;
    // Add recommended addon products price
    if (selectedRecommendedAddons && selectedRecommendedAddons.length > 0) {
      const recommendedAddonsTotal = selectedRecommendedAddons.reduce(
        (sum, addon) => sum + (addon.price || 0) * (addon.quantity || 1),
        0
      );
      itemPrice += recommendedAddonsTotal;
    }

    const subtotal = itemPrice * quantity;

    // Find or create cart
    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }

    // Check if same item with same options exists
    const existingItemIndex = cart.items.findIndex((item) => {
      const sameProduct = item.product.toString() === productId;
      const sameRecommendedAddons =
        JSON.stringify(item.selectedRecommendedAddons) ===
        JSON.stringify(selectedRecommendedAddons);
      return sameProduct && sameRecommendedAddons;
    });

    if (existingItemIndex > -1) {
      // Update quantity of existing item
      cart.items[existingItemIndex].quantity += quantity;
      cart.items[existingItemIndex].subtotal =
        cart.items[existingItemIndex].quantity * itemPrice;
    } else {
      // Add new item
      cart.items.push({
        product: productId,
        quantity,
        price: product.price,
        selectedRecommendedAddons,
        notes,
        subtotal,
      });
    }

    await cart.save();

    // Populate cart before sending
    cart = await Cart.findById(cart._id)
      .populate({
        path: "items.product",
        select: "name price image isAvailable category recommendedAddons",
        populate: [
          {
            path: "category",
            select: "name",
          },
          {
            path: "recommendedAddons",
            select: "name price image isAvailable",
          },
        ],
      })
      .populate({
        path: "items.selectedRecommendedAddons.product",
        select: "name price image isAvailable",
      });

    // Filter out items with null products
    cart.items = cart.items.filter((item) => item.product !== null);

    // Get store settings for tax and service fee
    const store = await Store.findOne({ isActive: true });
    const serviceFee = store?.deliverySettings?.serviceFee || 0.5;
    const taxRate = store?.deliverySettings?.taxRate || 0;

    // Calculate tax
    const cartSubtotal = cart.totalPrice || 0;
    const tax = (cartSubtotal * taxRate) / 100;

    // Add itemCount and pricing details for frontend compatibility
    const cartData = cart.toObject();
    cartData.itemCount = cart.totalItems || 0;
    cartData.subtotal = cartSubtotal;
    cartData.serviceFee = serviceFee;
    cartData.tax = parseFloat(tax.toFixed(2));
    cartData.taxRate = taxRate;

    successResponse(res, {
      statusCode: 200,
      message: "Item added to cart successfully",
      payload: { cart: cartData },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update cart item quantity
 * @ROUTE /api/v1/cart/update/:itemId
 * @method PUT
 * @access private
 */
const updateCartItem = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;
    const { quantity, selectedRecommendedAddons } = req.body;

    if (!quantity || quantity < 1) {
      throw createError(400, "Quantity must be at least 1");
    }

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      throw createError(404, "Cart not found");
    }

    const item = cart.items.id(itemId);
    if (!item) {
      throw createError(404, "Item not found in cart");
    }

    // Update selectedRecommendedAddons if provided
    if (selectedRecommendedAddons !== undefined) {
      item.selectedRecommendedAddons = selectedRecommendedAddons;
    }

    // Recalculate subtotal
    let itemPrice = item.price;
    // Add recommended addon products price
    if (
      item.selectedRecommendedAddons &&
      item.selectedRecommendedAddons.length > 0
    ) {
      const recommendedAddonsTotal = item.selectedRecommendedAddons.reduce(
        (sum, addon) => sum + (addon.price || 0) * (addon.quantity || 1),
        0
      );
      itemPrice += recommendedAddonsTotal;
    }

    item.quantity = quantity;
    item.subtotal = itemPrice * quantity;

    await cart.save();

    // Populate cart before sending
    const updatedCart = await Cart.findById(cart._id)
      .populate({
        path: "items.product",
        select: "name price image isAvailable category recommendedAddons",
        populate: [
          {
            path: "category",
            select: "name",
          },
          {
            path: "recommendedAddons",
            select: "name price image isAvailable",
          },
        ],
      })
      .populate({
        path: "items.selectedRecommendedAddons.product",
        select: "name price image isAvailable",
      });

    // Filter out items with null products
    updatedCart.items = updatedCart.items.filter(
      (item) => item.product !== null
    );

    // Get store settings for tax and service fee
    const store = await Store.findOne({ isActive: true });
    const serviceFee = store?.deliverySettings?.serviceFee || 0.5;
    const taxRate = store?.deliverySettings?.taxRate || 0;

    // Calculate tax
    const cartSubtotal = updatedCart.totalPrice || 0;
    const tax = (cartSubtotal * taxRate) / 100;

    // Add itemCount and pricing details for frontend compatibility
    const cartData = updatedCart.toObject();
    cartData.itemCount = updatedCart.totalItems || 0;
    cartData.subtotal = cartSubtotal;
    cartData.serviceFee = serviceFee;
    cartData.tax = parseFloat(tax.toFixed(2));
    cartData.taxRate = taxRate;

    successResponse(res, {
      statusCode: 200,
      message: "Cart item updated successfully",
      payload: { cart: cartData },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Remove item from cart
 * @ROUTE /api/v1/cart/remove/:itemId
 * @method DELETE
 * @access private
 */
const removeFromCart = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      throw createError(404, "Cart not found");
    }

    // Remove item using pull
    cart.items.pull(itemId);
    await cart.save();

    // Populate cart before sending
    const updatedCart = await Cart.findById(cart._id)
      .populate({
        path: "items.product",
        select: "name price image isAvailable category recommendedAddons",
        populate: [
          {
            path: "category",
            select: "name",
          },
          {
            path: "recommendedAddons",
            select: "name price image isAvailable",
          },
        ],
      })
      .populate({
        path: "items.selectedRecommendedAddons.product",
        select: "name price image isAvailable",
      });

    // Filter out items with null products
    updatedCart.items = updatedCart.items.filter(
      (item) => item.product !== null
    );

    // Get store settings for tax and service fee
    const store = await Store.findOne({ isActive: true });
    const serviceFee = store?.deliverySettings?.serviceFee || 0.5;
    const taxRate = store?.deliverySettings?.taxRate || 0;

    // Calculate tax
    const cartSubtotal = updatedCart.totalPrice || 0;
    const tax = (cartSubtotal * taxRate) / 100;

    // Add itemCount and pricing details for frontend compatibility
    const cartData = updatedCart.toObject();
    cartData.itemCount = updatedCart.totalItems || 0;
    cartData.subtotal = cartSubtotal;
    cartData.serviceFee = serviceFee;
    cartData.tax = parseFloat(tax.toFixed(2));
    cartData.taxRate = taxRate;

    successResponse(res, {
      statusCode: 200,
      message: "Item removed from cart successfully",
      payload: { cart: cartData },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Clear cart
 * @ROUTE /api/v1/cart/clear
 * @method DELETE
 * @access private
 */
const clearCart = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      throw createError(404, "Cart not found");
    }

    cart.items = [];
    await cart.save();

    // Get store settings for tax and service fee
    const store = await Store.findOne({ isActive: true });
    const serviceFee = store?.deliverySettings?.serviceFee || 0.5;
    const taxRate = store?.deliverySettings?.taxRate || 0;

    // Add itemCount and pricing details for frontend compatibility
    const cartData = cart.toObject();
    cartData.itemCount = 0;
    cartData.subtotal = 0;
    cartData.serviceFee = serviceFee;
    cartData.tax = 0;

    successResponse(res, {
      statusCode: 200,
      message: "Cart cleared successfully",
      payload: { cart: cartData },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};
