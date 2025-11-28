import mongoose from "mongoose";

const farmerSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    farmname: {
      type: String,
      required: false,
    },

    address: {
      type: String,
      required: false,
    },

    status: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    verification_docs: [{ type: String }], // URLs to Cloudinary images
  },
  { timestamps: true },
);

const Farmer = mongoose.model("Farmer", farmerSchema);
export default Farmer;
