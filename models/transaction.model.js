import mongoose from "mongoose";

const TransactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  cartId: { type: mongoose.Schema.Types.ObjectId, ref: "Cart" },
  amount: Number,
  reference: String, // Paystack Ref
  status: {
    type: String,
    enum: ["PENDING", "SUCCESS", "FAILED"],
    default: "PENDING",
  },

  // SAVE THE ADDRESS HERE
  deliveryAddress: {
    address: String,
    city: String,
    phone: String,
    location: {
      type: { type: String, default: "Point" },
      coordinates: [Number],
    },
  },
  createdAt: { type: Date, default: Date.now, expires: 3600 }, // Auto-delete after 1 hour if not paid
});

const Transaction = mongoose.model("Transaction", TransactionSchema);

export default Transaction;
