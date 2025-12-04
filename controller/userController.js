const User = require("../models/User");
const { successResponse } = require("./responseController");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../utils/cloudinaryUpload");

/**
 * @DESC Get all users (Admin only)
 * @ROUTE /api/v1/users/all
 * @method GET
 * @access private/admin
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, status, search, limit = 50, page = 1 } = req.query;

    const query = {};

    // Filter by role
    if (role) {
      query.role = role;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Search by name or email
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await User.countDocuments(query);

    successResponse(res, {
      statusCode: 200,
      message: "Users fetched successfully",
      payload: {
        users,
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
 * @DESC Update user role (Admin only)
 * @ROUTE /api/v1/users/:id/role
 * @method PATCH
 * @access private/admin
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validate role
    const validRoles = [
      "user",
      "admin",
      "super_admin",
      "kitchen_staff",
      "delivery_staff",
    ];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid role. Must be user, admin, super_admin, kitchen_staff, or delivery_staff",
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "User role updated successfully",
      payload: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update user status (Admin only) - Ban/Unban
 * @ROUTE /api/v1/users/:id/status
 * @method PATCH
 * @access private/admin
 */
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate status
    const validStatuses = ["active", "banned", "inactive"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Must be active, banned, or inactive",
      });
    }

    // Determine isActive based on status
    const updates = { status };
    if (status === "active") updates.isActive = true;
    if (status === "inactive" || status === "banned") updates.isActive = false;

    const user = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: `User ${
        status === "banned" ? "banned" : "status updated"
      } successfully`,
      payload: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get user by ID (Admin only)
 * @ROUTE /api/v1/users/:id
 * @method GET
 * @access private/admin
 */
const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "User fetched successfully",
      payload: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Delete user (Admin only)
 * @ROUTE /api/v1/users/:id
 * @method DELETE
 * @access private/admin
 */
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    successResponse(res, {
      statusCode: 200,
      message: "User deleted successfully",
      payload: null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Update user profile (User)
 * @ROUTE /api/v1/users/profile
 * @method PUT
 * @access private
 */
const updateUserProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { name, phone } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Update basic info
    if (name) user.name = name;
    if (phone) user.phone = phone;

    // Handle photo upload if file is provided
    if (req.file) {
      try {
        // Delete old photo from Cloudinary if exists (only if it has public_id)
        if (user.avatar?.public_id) {
          await deleteFromCloudinary(user.avatar.public_id);
        }

        // Upload new photo
        const imageData = await uploadToCloudinary(
          req.file.buffer,
          "crazy-dragon/users"
        );
        user.avatar = {
          public_id: imageData.public_id,
          url: imageData.url,
        };
      } catch (uploadError) {
        console.error("Photo upload error:", uploadError);
        throw new Error("Failed to upload photo");
      }
    }

    await user.save();

    const updatedUser = await User.findById(userId).select("-password");

    successResponse(res, {
      statusCode: 200,
      message: "Profile updated successfully",
      payload: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Toggle user active status (Admin only)
 * @ROUTE /api/v1/users/:id/toggle-status
 * @method PATCH
 * @access private/admin
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    successResponse(res, {
      statusCode: 200,
      message: `User ${
        user.isActive ? "activated" : "deactivated"
      } successfully`,
      payload: { user },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @DESC Get user order history (Admin only)
 * @ROUTE /api/v1/users/:id/orders
 * @method GET
 * @access private/admin
 */
const getUserOrders = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit = 10, page = 1 } = req.query;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const Order = require("../models/Order");

    const skip = (page - 1) * limit;

    const orders = await Order.find({ user: id })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate("items.product", "name image price");

    const total = await Order.countDocuments({ user: id });

    successResponse(res, {
      statusCode: 200,
      message: "User orders fetched successfully",
      payload: {
        orders,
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

module.exports = {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  getUserById,
  deleteUser,
  updateUserProfile,
  toggleUserStatus,
  getUserOrders,
};
