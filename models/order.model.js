const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema(
  {
    // Participants
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Assigned later

    // Order Details
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String, // Snapshot (in case product name changes later)
        price: Number, // Snapshot (in case price changes later)
        quantity: Number,
        unit: String,
        image: String,
      },
    ],

    // Financials
    subtotal: Number, // (Items * Price)
    deliveryFee: Number, // Flat rate or calculated distance
    totalAmount: Number, // (Subtotal + Delivery)
    agriPointCommission: Number, // Calculated on backend (e.g. 5%)

    // Payment
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed"],
      default: "Pending",
    },
    paymentRef: String, // Paystack/Flutterwave Ref

    // Fulfillment Status
    status: {
      type: String,
      enum: [
        "Pending", // Buyer paid, waiting for Farmer
        "Processing", // Farmer accepted, packing items
        "Ready for Pickup", // Farmer done, waiting for Driver
        "Out for Delivery", // Driver picked up
        "Delivered", // Buyer received
        "Cancelled", // Refund needed
      ],
      default: "Pending",
    },

    // Logistics Data
    deliveryAddress: {
      fullName: String,
      phone: String,
      address: String,
      city: String,
      coordinates: {
        // CRITICAL for Map Navigation
        lat: Number,
        lng: Number,
      },
    },
    pickupAddress: {
      // Copied from Farmer's profile at time of order
      address: String,
      coordinates: { lat: Number, lng: Number },
    },

    // Audit Trail
    timeline: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        note: String, // e.g. "Driver Emmanuel accepted job"
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Order", OrderSchema);
