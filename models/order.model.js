import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema(
  {
    checkoutGroupId: { type: String, required: true, index: true },

    // Participants
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Buyer",
      required: true,
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farmer",
      required: true,
      index: true,
    },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: "Logistics" }, // Assigned later

    // Order Details
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: { type: String, required: true }, // Snapshot (in case product name changes later)
        price: { type: Number, required: true }, // Snapshot (in case price changes later)
        quantity: { type: Number, required: true },
        unit: String,
        image: String,
      },
    ],

    // Financials
    subtotal: { type: Number, required: true }, // (Items * Price)
    deliveryFee: { type: Number, required: true }, // Flat rate or calculated distance
    totalAmount: { type: Number, required: true }, // (Subtotal + Delivery)
    // agriPointCommission: Number, // Calculated on backend (e.g. 5%)

    platformFee: { type: Number, default: 0 },
    farmerPayout: { type: Number, default: 0 },

    // Payment
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed"],
      default: "Pending",
    },
    paymentRef: { type: String, required: true }, // Paystack/Flutterwave Ref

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
        "Returned",
      ],
      default: "Pending",
      index: true,
    },

    deliveryCode: { type: String },

    // Logistics Data
    deliveryAddress: {
      fullName: String,
      phone: String,
      address: String,
      city: String,
      location: {
        type: { type: String, default: "Point" },
        coordinates: { type: [Number], index: "2dsphere" },
      },
    },

    pickupAddress: {
      // Copied from Farmer's profile at time of order
      address: String,
      location: {
        type: { type: String, default: "Point" },
        coordinates: { type: [Number] },
      },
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

// Indexes for common queries
OrderSchema.index({ createdAt: -1 }); // Sort by newest
OrderSchema.index({ "deliveryAddress.location": "2dsphere" }); // For geospatial queries

const Order = mongoose.model("Order", OrderSchema);
export default Order;
