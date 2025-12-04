const mongoose = require("mongoose");

const StoreSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    storeId: {
      type: String,
      required: true,
      unique: true,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String },
      postalCode: { type: String },
      country: { type: String, default: "Netherlands" },
      fullAddress: { type: String, required: true },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    contact: {
      phone: { type: String, required: true },
      email: { type: String },
    },
    deliverySettings: {
      radiusKm: {
        type: Number,
        required: true,
        default: 15,
        min: 1,
        max: 100,
      },
      deliveryFee: {
        type: Number,
        required: true,
        default: 2.5,
        min: 0,
      },
      serviceFee: {
        type: Number,
        default: 0.5,
        min: 0,
      },
      taxRate: {
        type: Number,
        default: 0, // Percentage (e.g., 9 for 9%)
        min: 0,
        max: 100,
      },
      minimumOrderAmount: {
        type: Number,
        default: 10,
        min: 0,
      },
      estimatedDeliveryTime: {
        min: { type: Number, default: 30 },
        max: { type: Number, default: 45 },
      },
      distanceBasedFees: {
        enabled: { type: Boolean, default: false },
        tiers: [
          {
            maxKm: { type: Number },
            fee: { type: Number },
          },
        ],
      },
    },
    operatingHours: {
      monday: {
        open: { type: String, default: "10:00" },
        close: { type: String, default: "22:00" },
        isOpen: { type: Boolean, default: true },
      },
      tuesday: {
        open: { type: String, default: "10:00" },
        close: { type: String, default: "22:00" },
        isOpen: { type: Boolean, default: true },
      },
      wednesday: {
        open: { type: String, default: "10:00" },
        close: { type: String, default: "22:00" },
        isOpen: { type: Boolean, default: true },
      },
      thursday: {
        open: { type: String, default: "10:00" },
        close: { type: String, default: "22:00" },
        isOpen: { type: Boolean, default: true },
      },
      friday: {
        open: { type: String, default: "10:00" },
        close: { type: String, default: "23:00" },
        isOpen: { type: Boolean, default: true },
      },
      saturday: {
        open: { type: String, default: "10:00" },
        close: { type: String, default: "23:00" },
        isOpen: { type: Boolean, default: true },
      },
      sunday: {
        open: { type: String, default: "11:00" },
        close: { type: String, default: "21:00" },
        isOpen: { type: Boolean, default: true },
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    coverageArea: {
      // Optional: Define specific coverage areas (cities, districts)
      cities: [{ type: String }],
      districts: [{ type: String }],
      postalCodes: [{ type: String }],
    },
    excludedAreas: {
      // Areas to exclude even if within radius
      cities: [{ type: String }],
      districts: [{ type: String }],
      postalCodes: [{ type: String }],
    },
    settings: {
      allowPickup: { type: Boolean, default: true },
      allowDelivery: { type: Boolean, default: true },
      showOnWebsite: { type: Boolean, default: true },
    },
    stats: {
      totalOrders: { type: Number, default: 0 },
      activeOrders: { type: Number, default: 0 },
      rating: { type: Number, default: 0, min: 0, max: 5 },
      reviewCount: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

// Create 2dsphere index for geospatial queries
StoreSchema.index({ location: "2dsphere" });

// Methods
StoreSchema.methods.isWithinDeliveryRadius = function (
  customerLat,
  customerLng
) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(customerLat - this.location.coordinates[1]);
  const dLon = toRadians(customerLng - this.location.coordinates[0]);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(this.location.coordinates[1])) *
      Math.cos(toRadians(customerLat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return {
    isWithin: distance <= this.deliverySettings.radiusKm,
    distance: parseFloat(distance.toFixed(2)),
  };
};

StoreSchema.methods.isCurrentlyOpen = function () {
  const now = new Date();
  const days = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const currentDay = days[now.getDay()];
  const currentTime = now.toTimeString().slice(0, 5); // "HH:MM"

  const hours = this.operatingHours[currentDay];

  if (!hours.isOpen) return false;

  return currentTime >= hours.open && currentTime <= hours.close;
};

StoreSchema.methods.getDeliveryFee = function (distance) {
  if (!this.deliverySettings.distanceBasedFees.enabled) {
    return this.deliverySettings.deliveryFee;
  }

  const tier = this.deliverySettings.distanceBasedFees.tiers.find(
    (t) => distance <= t.maxKm
  );

  return tier ? tier.fee : this.deliverySettings.deliveryFee;
};

// Static methods
StoreSchema.statics.findNearestStore = async function (
  customerLat,
  customerLng
) {
  const stores = await this.find({
    isActive: true,
    "settings.allowDelivery": true,
  });

  let nearest = null;
  let minDistance = Infinity;

  stores.forEach((store) => {
    const result = store.isWithinDeliveryRadius(customerLat, customerLng);
    if (result.distance < minDistance) {
      minDistance = result.distance;
      nearest = {
        ...store.toObject(),
        distance: result.distance,
        isWithin: result.isWithin,
      };
    }
  });

  return nearest;
};

StoreSchema.statics.findStoresInRange = async function (
  customerLat,
  customerLng,
  maxDistance = 50
) {
  const stores = await this.find({ isActive: true });

  const storesWithDistance = stores
    .map((store) => {
      const result = store.isWithinDeliveryRadius(customerLat, customerLng);
      return {
        ...store.toObject(),
        distance: result.distance,
        canDeliver: result.isWithin,
      };
    })
    .filter((store) => store.distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance);

  return storesWithDistance;
};

function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

module.exports = mongoose.model("Store", StoreSchema);
