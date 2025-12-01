import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema({

  // Connected buyer
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  // Multiple product purchase allowed
  products: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
      },
      quantity: {
        type: Number,
        required: true,
        min: 1
      },
      price: {    // Saves product price at time of purchase
        type: Number,
        required: true
      }
    }
  ],

  // Track total amount for order
  totalAmount: {
    type: Number,
    required: true
  },

  orderStatus: {
    type: String,
    enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
    default: "pending"
  },

  paymentStatus: {
    type: String,
    enum: ["pending", "paid", "refunded"],
    default: "pending"
  }

}, { timestamps: true });

const Order = mongoose.model("Order", OrderSchema);
export default Order