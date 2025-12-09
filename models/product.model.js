import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farmer",
      required: true,
    },
    name: { type: String, required: true },
    description: { type: String, required: true }, // required for quality control
    category: {
      type: String,
      enum: ["Tubers", "Vegetables", "Grains", "Fruits", "Livestock", "Oils"],
      required: true,
    },

    images: {
      type: [String],
      validate: {
        validator: function (v) {
          return v && v.length > 0;
        },
        message: "You must upload at least one image of your produce.",
      },
    },
    views: {
      type: Number,
      default: 0,
    },

    price: { type: Number, required: true },
    unit: { type: String, required: true },

    quantity: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["In Stock", "Low Stock", "Out of Stock"],
      default: "In Stock",
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// pre-save hook to auto-update status based on quantity
ProductSchema.pre("save", function () {
  if (this.quantity === 0) {
    this.status = "Out of Stock";
  } else if (this.quantity < 10) {
    this.status = "Low Stock";
  } else {
    this.status = "In Stock";
  }
});

// 1. Index for fast category filtering and sorting by date
ProductSchema.index({ category: 1, createdAt: -1 });

// 2. Index for price filtering
ProductSchema.index({ price: 1 });

// 3. Index for search (Optional, but faster than Regex for huge dbs)
// ProductSchema.index(
//   { name: "text", tags: "text", description: "text" },
//   { weights: { name: 5, tags: 3, description: 1 } },
// );
const Product = mongoose.model("Product", ProductSchema);
export { Product };
