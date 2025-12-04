const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
  },
  image: {
    type: String,
  },
  selectedRecommendedAddons: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
      quantity: {
        type: Number,
        default: 1,
      },
      price: Number,
      name: String,
    },
  ],
  notes: {
    type: String,
  },
  subtotal: {
    type: Number,
    required: true,
  },
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderNumber: {
      type: String,
      unique: true,
    },
    items: [orderItemSchema],
    customerInfo: {
      firstName: {
        type: String,
        required: true,
      },
      lastName: {
        type: String,
        required: true,
      },
      email: {
        type: String,
        required: true,
      },
      phone: {
        type: String,
        required: true,
      },
    },
    deliveryInfo: {
      type: {
        type: String,
        enum: ["delivery", "collection"],
        required: true,
      },
      address: {
        street: String,
        city: String,
        postalCode: String,
        country: String,
      },
      collectionTime: {
        date: Date,
        time: String,
      },
      asap: {
        type: Boolean,
        default: false,
      },
    },
    pricing: {
      subtotal: {
        type: Number,
        required: true,
      },
      deliveryFee: {
        type: Number,
        default: 0,
      },
      serviceFee: {
        type: Number,
        default: 0,
      },
      tax: {
        type: Number,
        default: 0,
      },
      taxRate: {
        type: Number,
        default: 0,
      },
      discount: {
        type: Number,
        default: 0,
      },
      total: {
        type: Number,
        required: true,
      },
    },
    payment: {
      method: {
        type: String,
        enum: ["ideal", "card", "apple_pay", "google_pay", "paypal", "cash"],
        required: true,
      },
      status: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending",
      },
      stripePaymentIntentId: {
        type: String,
      },
      stripePaymentMethodId: {
        type: String,
      },
      paidAt: {
        type: Date,
      },
      transactionId: {
        type: String,
      },
    },
    voucher: {
      code: String,
      discount: Number,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "confirmed",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "rejected",
      ],
      default: "pending",
    },
    statusHistory: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        note: String,
      },
    ],
    assignedTo: {
      kitchen: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      delivery: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },
    estimatedDeliveryTime: {
      type: Date,
    },
    actualDeliveryTime: {
      type: Date,
    },
    preparationTime: {
      started: Date,
      completed: Date,
    },
    printStatus: {
      kitchenPrinted: { type: Boolean, default: false },
      receiptPrinted: { type: Boolean, default: false },
      printedAt: Date,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Review",
    },
    notes: {
      type: String,
    },
    adminNotes: {
      type: String,
    },
    cancelReason: {
      type: String,
    },
    rejectionReason: {
      type: String,
    },
    deliveredAt: {
      type: Date,
    },
    refund: {
      status: {
        type: String,
        enum: ["none", "pending", "processed", "failed"],
        default: "none",
      },
      amount: Number,
      reason: String,
      processedAt: Date,
      refundId: String,
    },
  },
  { timestamps: true }
);

// Generate order number before saving
orderSchema.pre("save", function (next) {
  if (!this.orderNumber) {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    this.orderNumber = `ORD-${timestamp}-${random}`;
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
