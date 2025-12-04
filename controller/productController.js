const createError = require("http-errors");
const Product = require("../models/Product");
const Category = require("../models/Category");
const { successResponse } = require("./responseController");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../utils/cloudinaryUpload");
const createHttpError = require("http-errors");

/**
 * @DESC Get all products with filters
 * @ROUTE /api/v1/products
 * @method GET
 * @access public
 */
const getAllProducts = async (req, res, next) => {
  try {
    const {
      category,
      search,
      featured,
      sort,
      limit,
      page = 1,
      showAll = false, // For admin to see all products including inactive
    } = req.query;

    // Set default limit: 100 for admin (showAll), 20 for public
    const defaultLimit = showAll === "true" || showAll === true ? 100 : 20;
    // If client passes limit=0 treat it as "no limit" (return all matching products)
    const noLimit = typeof limit !== "undefined" && parseInt(limit) === 0;
    const effectiveLimit = noLimit
      ? null
      : limit
      ? parseInt(limit)
      : defaultLimit;

    // Build query - show all products for admin, only available for public
    const query = {};
    if (!showAll || showAll === "false") {
      query.isAvailable = true;
    }

    // Handle category filtering
    if (category) {
      // If specific category requested, check if it exists and is active
      const categoryDoc = await Category.findOne({ slug: category });
      if (categoryDoc) {
        // For public users, only show if category is active
        if (showAll === "true" || showAll === true || categoryDoc.isActive) {
          query.category = categoryDoc._id;
        } else {
          // Category is inactive for public users - return empty results
          query.category = null;
        }
      }
    } else {
      // No specific category - for public users, only show products from active categories
      if (!showAll || showAll === "false") {
        const activeCategories = await Category.find({ isActive: true }).select(
          "_id"
        );
        const activeCategoryIds = activeCategories.map((cat) => cat._id);
        query.category = { $in: activeCategoryIds };
      }
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    if (featured === "true") {
      query.isFeatured = true;
    }

    // Sorting
    let sortOption = {};
    if (sort === "price_low") sortOption.price = 1;
    else if (sort === "price_high") sortOption.price = -1;
    else if (sort === "name") sortOption.name = 1;
    else sortOption.createdAt = -1;

    // Pagination
    const skip = (page - 1) * effectiveLimit;

    let queryBuilder = Product.find(query)
      .populate("category", "name slug")
      .populate("recommendedAddons", "name price image isAvailable")
      .sort(sortOption)
      .skip(skip);

    if (!noLimit) {
      queryBuilder = queryBuilder.limit(effectiveLimit);
    }

    const products = await queryBuilder;

    const total = await Product.countDocuments(query);

    successResponse(res, {
      statusCode: 200,
      message: "Products fetched successfully",
      payload: {
        products,
        pagination: {
          total,
          page: parseInt(page),
          pages: noLimit ? 1 : Math.ceil(total / effectiveLimit),
          limit: noLimit ? total : effectiveLimit,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get single product by slug or ID
 * @ROUTE /api/v1/products/:identifier
 * @method GET
 * @access public
 */
const getProductById = async (req, res, next) => {
  try {
    const { identifier } = req.params;

    let product;

    // Check if identifier is ObjectId or slug
    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(identifier)
        .populate("category", "name slug")
        .populate("recommendedAddons", "name price image isAvailable stock");
    } else {
      product = await Product.findOne({ slug: identifier })
        .populate("category", "name slug")
        .populate("recommendedAddons", "name price image isAvailable stock");
    }

    if (!product) {
      throw createError(404, "Product not found");
    }

    successResponse(res, {
      statusCode: 200,
      message: "Product fetched successfully",
      payload: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get products by category
 * @ROUTE /api/v1/products/category/:slug
 * @method GET
 * @access public
 */
const getProductsByCategory = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const { limit = 20, page = 1 } = req.query;

    const category = await Category.findOne({ slug });

    if (!category) {
      throw createError(404, "Category not found");
    }

    const skip = (page - 1) * limit;

    const products = await Product.find({
      category: category._id,
      isAvailable: true,
    })
      .populate("category", "name slug")
      .populate("recommendedAddons", "name price image isAvailable")
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Product.countDocuments({
      category: category._id,
      isAvailable: true,
    });

    successResponse(res, {
      statusCode: 200,
      message: "Products fetched successfully",
      payload: {
        category: {
          name: category.name,
          slug: category.slug,
          description: category.description,
        },
        products,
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
 * @DESC Create new product (Admin)
 * @ROUTE /api/v1/products
 * @method POST
 * @access private/admin
 */
const createProduct = async (req, res, next) => {
  try {
    const productData = req.body;

    if (
      !productData.name ||
      !productData.description ||
      !productData.price ||
      !productData.category
    ) {
      throw createError(400, "All fields are required");
    }

    // Generate slug from name
    const slug = productData.name.toLowerCase().replace(/\s+/g, "-");

    // Check if product with same slug already exists
    const existingProduct = await Product.findOne({ slug });
    if (existingProduct) {
      throw createError(
        400,
        `Product with name "${productData.name}" already exists`
      );
    }

    console.log(productData);
    // Check if category exists
    const category = await Category.findById(productData.category);
    if (!category) {
      throw createError(404, "Category not found");
    }

    // Parse recommendedAddons if they come as JSON string
    if (
      productData.recommendedAddons &&
      typeof productData.recommendedAddons === "string"
    ) {
      try {
        productData.recommendedAddons = JSON.parse(
          productData.recommendedAddons
        );
      } catch (e) {
        console.error("Error parsing recommendedAddons:", e);
        productData.recommendedAddons = [];
      }
    }

    // Handle image upload if file is provided
    if (req.file) {
      try {
        const imageData = await uploadToCloudinary(
          req.file.buffer,
          "crazy-dragon/products"
        );
        productData.image = {
          public_id: imageData.public_id,
          url: imageData.url,
        };
      } catch (uploadError) {
        throw createError(500, "Failed to upload image");
      }
    }

    const product = await Product.create(productData);

    successResponse(res, {
      statusCode: 201,
      message: "Food created successfully",
      payload: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update product (Admin)
 * @ROUTE /api/v1/products/:id
 * @method PUT
 * @access private/admin
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Find existing product
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      throw createError(404, "Product not found");
    }

    if (updateData.category) {
      const category = await Category.findById(updateData.category);
      if (!category) {
        throw createError(404, "Category not found");
      }
    }

    // Parse recommendedAddons if they come as JSON string
    if (
      updateData.recommendedAddons &&
      typeof updateData.recommendedAddons === "string"
    ) {
      try {
        updateData.recommendedAddons = JSON.parse(updateData.recommendedAddons);
      } catch (e) {
        console.error("Error parsing recommendedAddons:", e);
        updateData.recommendedAddons = [];
      }
    }

    // Handle image upload if new file is provided
    if (req.file) {
      try {
        // Delete old image from Cloudinary if exists
        if (existingProduct.image?.public_id) {
          await deleteFromCloudinary(existingProduct.image.public_id);
        }

        // Upload new image
        const imageData = await uploadToCloudinary(
          req.file.buffer,
          "crazy-dragon/products"
        );
        updateData.image = {
          public_id: imageData.public_id,
          url: imageData.url,
        };
      } catch (uploadError) {
        console.error("Image upload error:", uploadError);
        throw createError(500, "Failed to upload image");
      }
    }

    const product = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate("category", "name slug")
      .populate("recommendedAddons", "name price image isAvailable");

    successResponse(res, {
      statusCode: 200,
      message: "Product updated successfully",
      payload: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Delete product (Admin)
 * @ROUTE /api/v1/products/:id
 * @method DELETE
 * @access private/admin
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);

    if (!product) {
      throw createError(404, "Product not found");
    }

    // Delete image from Cloudinary if exists
    if (product.image?.public_id) {
      try {
        await deleteFromCloudinary(product.image.public_id);
      } catch (cloudinaryError) {
        console.error("Cloudinary deletion error:", cloudinaryError);
        // Continue with product deletion even if Cloudinary fails
      }
    }

    await Product.findByIdAndDelete(id);

    successResponse(res, {
      statusCode: 200,
      message: "Product deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get all categories
 * @ROUTE /api/v1/categories
 * @method GET
 * @access public
 */
const getAllCategories = async (req, res, next) => {
  try {
    const { showAll = false, search } = req.query;

    // Build query - show all categories for admin, only active for public
    const query = {};
    if (!showAll || showAll === "false") {
      query.isActive = true;
    }

    // Add search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const categories = await Category.find(query).sort({
      createdAt: -1,
    });

    // Add product count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const productCount = await Product.countDocuments({
          category: category._id,
        });
        return {
          ...category.toObject(),
          productCount,
        };
      })
    );

    successResponse(res, {
      statusCode: 200,
      message: "Categories fetched successfully",
      payload: {
        categories: categoriesWithCount,
        total: categoriesWithCount.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Create category (Admin)
 * @ROUTE /api/v1/categories
 * @method POST
 * @access private/admin
 */
const createCategory = async (req, res, next) => {
  try {
    if (!req.body.name || !req.body.slug) {
      throw createHttpError(400, "Category name required");
    }

    const category = await Category.create(req.body);

    successResponse(res, {
      statusCode: 201,
      message: "Category created successfully",
      payload: { category },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update category (Admin)
 * @ROUTE /api/v1/admin/categories/:id
 * @method PUT
 * @access private/admin
 */
const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, description, isActive } = req.body;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check if slug already exists (excluding current category)
    if (slug && slug !== category.slug) {
      const existingCategory = await Category.findOne({ slug });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Category with this slug already exists",
        });
      }
    }

    // Update fields
    if (name) category.name = name;
    if (slug) category.slug = slug;
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    successResponse(res, {
      statusCode: 200,
      message: "Category updated successfully",
      payload: { category },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Delete category (Admin)
 * @ROUTE /api/v1/admin/categories/:id
 * @method DELETE
 * @access private/admin
 */
const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // Check if category has products
    const productCount = await Product.countDocuments({ category: id });

    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It has ${productCount} product(s) associated with it. Please reassign or delete those products first.`,
      });
    }

    await Category.findByIdAndDelete(id);

    successResponse(res, {
      statusCode: 200,
      message: "Category deleted successfully",
      payload: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Toggle product availability status (Admin)
 * @ROUTE /api/v1/products/:id/toggle-status
 * @method PATCH
 * @access private/admin
 */
const toggleProductStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);

    if (!product) {
      throw createError(404, "Product not found");
    }

    product.isAvailable = !product.isAvailable;
    await product.save();

    successResponse(res, {
      statusCode: 200,
      message: `Product ${
        product.isAvailable ? "activated" : "deactivated"
      } successfully`,
      payload: { product },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Toggle category active status (Admin)
 * @ROUTE /api/v1/categories/:id/toggle-status
 * @method PATCH
 * @access private/admin
 */
const toggleCategoryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      throw createError(404, "Category not found");
    }

    category.isActive = !category.isActive;
    await category.save();

    successResponse(res, {
      statusCode: 200,
      message: `Category ${
        category.isActive ? "activated" : "deactivated"
      } successfully`,
      payload: { category },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
