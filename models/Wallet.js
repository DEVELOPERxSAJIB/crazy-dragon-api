const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["credit", "debit"],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
  },
  transactionId: {
    type: String,
  },
  status: {
    type: String,
    enum: ["pending", "completed", "failed"],
    default: "completed",
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    balance: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: "EUR",
    },
    transactions: [walletTransactionSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Method to add credit
walletSchema.methods.addCredit = function (
  amount,
  description,
  orderId,
  transactionId
) {
  this.balance += amount;
  this.transactions.push({
    type: "credit",
    amount,
    description,
    order: orderId,
    transactionId,
    status: "completed",
  });
  return this.save();
};

// Method to deduct amount
walletSchema.methods.deduct = function (
  amount,
  description,
  orderId,
  transactionId
) {
  if (this.balance < amount) {
    throw new Error("Insufficient wallet balance");
  }
  this.balance -= amount;
  this.transactions.push({
    type: "debit",
    amount,
    description,
    order: orderId,
    transactionId,
    status: "completed",
  });
  return this.save();
};

module.exports = mongoose.model("Wallet", walletSchema);
