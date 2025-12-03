const mongoose = require("mongoose");

const TransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    type: {
      type: String,
      enum: ["Credit", "Debit"], // Credit = Money In, Debit = Money Out
      required: true,
    },

    amount: { type: Number, required: true },

    category: {
      type: String,
      enum: [
        "Order Payment",
        "Payout",
        "Refund",
        "Logistics Earning",
        "Sale Earning",
      ],
    },

    description: { type: String }, // e.g. "Payout to GTBank"
    reference: { type: String }, // External Ref (Paystack) or Internal Order ID

    status: {
      type: String,
      enum: ["Pending", "Successful", "Failed"],
      default: "Pending",
    },

    // Balance Snapshot (Optional, but good for quick math)
    balanceAfter: Number,
  },
  { timestamps: true },
);

module.exports = mongoose.model("Transaction", TransactionSchema);
