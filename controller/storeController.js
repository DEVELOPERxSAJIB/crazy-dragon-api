const Store = require("../models/Store");

// @desc    Get all stores
// @route   GET /api/v1/stores
// @access  Public
exports.getAllStores = async (req, res) => {
  try {
    const { active, showOnWebsite } = req.query;

    let query = {};

    if (active !== undefined) {
      query.isActive = active === "true";
    }

    if (showOnWebsite !== undefined) {
      query["settings.showOnWebsite"] = showOnWebsite === "true";
    }

    const stores = await Store.find(query)
      .select("-manager")
      .sort({ createdAt: -1 });

    // Add isOpen status to each store
    const storesWithStatus = stores.map((store) => {
      const storeObj = store.toObject();
      storeObj.isOpen = store.isCurrentlyOpen();
      return storeObj;
    });

    res.status(200).json({
      success: true,
      count: storesWithStatus.length,
      data: storesWithStatus,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get single store
// @route   GET /api/v1/stores/:id
// @access  Public
exports.getStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    const storeObj = store.toObject();
    storeObj.isOpen = store.isCurrentlyOpen();

    res.status(200).json({
      success: true,
      data: storeObj,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Find nearest store to customer location
// @route   POST /api/v1/stores/nearest
// @access  Public
exports.findNearestStore = async (req, res) => {
  try {
    const { lat, lng } = req.body;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    const nearestStore = await Store.findNearestStore(
      parseFloat(lat),
      parseFloat(lng)
    );

    if (!nearestStore) {
      return res.status(404).json({
        success: false,
        message: "No active stores found",
      });
    }

    res.status(200).json({
      success: true,
      data: nearestStore,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Find stores in range of customer location
// @route   POST /api/v1/stores/in-range
// @access  Public
exports.findStoresInRange = async (req, res) => {
  try {
    const { lat, lng, maxDistance } = req.body;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    const stores = await Store.findStoresInRange(
      parseFloat(lat),
      parseFloat(lng),
      maxDistance || 50
    );

    res.status(200).json({
      success: true,
      count: stores.length,
      data: stores,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Validate delivery address
// @route   POST /api/v1/stores/validate-delivery
// @access  Public
exports.validateDelivery = async (req, res) => {
  try {
    const { lat, lng, address } = req.body;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: "Location coordinates are required",
      });
    }

    const nearestStore = await Store.findNearestStore(
      parseFloat(lat),
      parseFloat(lng)
    );

    if (!nearestStore) {
      return res.status(404).json({
        success: false,
        message: "No active stores found in your area",
        isValid: false,
      });
    }

    const isCurrentlyOpen = nearestStore.isCurrentlyOpen
      ? nearestStore.isCurrentlyOpen()
      : true;

    if (!nearestStore.isWithin) {
      return res.status(200).json({
        success: true,
        isValid: false,
        message: `This location is ${nearestStore.distance}km away from our nearest store (${nearestStore.name}). We deliver within ${nearestStore.deliverySettings.radiusKm}km.`,
        nearestStore: {
          id: nearestStore._id,
          name: nearestStore.name,
          distance: nearestStore.distance,
          maxRadius: nearestStore.deliverySettings.radiusKm,
        },
      });
    }

    const deliveryFee = nearestStore.getDeliveryFee
      ? nearestStore.getDeliveryFee(nearestStore.distance)
      : nearestStore.deliverySettings.deliveryFee;

    res.status(200).json({
      success: true,
      isValid: true,
      message: "Delivery available",
      data: {
        nearestStore: {
          id: nearestStore._id,
          name: nearestStore.name,
          address: nearestStore.address.fullAddress,
          phone: nearestStore.contact.phone,
          distance: nearestStore.distance,
          isOpen: isCurrentlyOpen,
        },
        delivery: {
          fee: deliveryFee,
          estimatedTime: nearestStore.deliverySettings.estimatedDeliveryTime,
          minimumOrder: nearestStore.deliverySettings.minimumOrderAmount,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create new store (Admin only) - DISABLED: Only one store allowed
// @route   POST /api/v1/stores
// @access  Private/Admin
exports.createStore = async (req, res) => {
  try {
    // Check if a store already exists
    const existingStoreCount = await Store.countDocuments();

    if (existingStoreCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          "A store already exists. You can only update the existing store. Multiple stores are not allowed.",
      });
    }

    const store = await Store.create(req.body);

    res.status(201).json({
      success: true,
      message: "Store created successfully",
      data: store,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update store (Admin only)
// @route   PUT /api/v1/stores/:id
// @access  Private/Admin
exports.updateStore = async (req, res) => {
  try {
    const store = await Store.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Store updated successfully",
      data: store,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete store (Admin only) - DISABLED: Cannot delete the only store
// @route   DELETE /api/v1/stores/:id
// @access  Private/Admin
exports.deleteStore = async (req, res) => {
  try {
    // Prevent deletion - system requires at least one store
    const storeCount = await Store.countDocuments();

    if (storeCount <= 1) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete the store. The system requires at least one store to operate.",
      });
    }

    const store = await Store.findByIdAndDelete(req.params.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Store deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Toggle store active status
// @route   PATCH /api/v1/stores/:id/toggle-active
// @access  Private/Admin
exports.toggleStoreStatus = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    store.isActive = !store.isActive;
    await store.save();

    res.status(200).json({
      success: true,
      message: `Store ${
        store.isActive ? "activated" : "deactivated"
      } successfully`,
      data: store,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
