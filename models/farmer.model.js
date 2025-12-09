import mongoose from "mongoose";

const farmerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    farmName: {
      type: String,
      // required: true, // Should probably be required for a verified farmer
      index: true,
    },

    // Text address for display (e.g., "123 Yam Road, Ekiti")
    address: {
      type: String,
      // required: true,
    },

    // === CRITICAL FOR DELIVERY CALCULATION ===
    // This allows MongoDB to do math on coordinates
    location: {
      type: {
        type: String,
        enum: ["Point"],
        // default: "Point",
      },
      coordinates: {
        type: [Number], // Format: [longitude, latitude]
        index: "2dsphere", // Creates the Geospatial Index
      },
    },

    status: {
      type: String,
      enum: ["new", "pending", "verified", "rejected"],
      default: "new",
    },

    verification_docs: [
      {
        type: {
          type: String,
          enum: ["id_card", "farm_proof"], // Optional: restrict to specific types
          required: true,
        },
        url: {
          type: String,
          required: true,
        },
      },
    ],

    // === FINANCIALS (For Payouts) ===
    // You need to know where to send their money
    bankDetails: {
      bankName: String,
      accountNumber: String,
      accountName: String,
      bankCode: String, // Useful for Paystack transfers
    },

    // Internal Wallet/Ledger
    walletBalance: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },

    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

// Index for finding farmers nearby (Critical for "Farmers near me" feature)
farmerSchema.index({ location: "2dsphere" });

const Farmer = mongoose.model("Farmer", farmerSchema);
export default Farmer;
