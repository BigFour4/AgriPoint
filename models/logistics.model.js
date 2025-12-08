import mongoose from "mongoose";

const VehicleSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["truck", "van", "bike", "tricycle"],
    required: true,
  },
  make: String, // e.g., Toyota
  model: String, // e.g., Dyna
  plateNumber: { type: String, required: true },
  capacity: { type: Number, required: true }, // in Kg or Tons
  isRefrigerated: { type: Boolean, default: false }, // Crucial for fresh produce
  images: [String], // URLs to vehicle photos
});

const LogisticsSchema = new mongoose.Schema(
  {
    // 1. Link to Auth User
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // 2. Business Details
    businessName: { type: String }, // If different from User name
    cacNumber: { type: String }, // Nigeria Corporate Affairs Commission (for verification)
    address: {
      street: String,
      city: String,
      state: String,
      lga: String, // Local Government Area
    },

    // 3. Operational Assets
    fleet: [VehicleSchema], // One provider might have multiple vehicles

    // 4. Service Area & Pricing
    coverageStates: [String], // e.g., ['Ekiti', 'Lagos', 'Ondo']
    baseRatePerKm: { type: Number, default: 0 }, // Helps in calculating estimates

    // 5. Trust & Status
    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["new", "pending", "verified", "rejected"],
      default: "new",
    },
    availabilityStatus: {
      type: String,
      enum: ["available", "busy", "offline"],
      default: "available",
    },

    // 6. Metrics
    completedTrips: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Logistics", LogisticsSchema);
