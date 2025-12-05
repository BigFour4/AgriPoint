const mongoose = require("mongoose");

const ReviewSchema = new mongoose.Schema(
  {
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: [true, "Please provide a rating between 1 and 5"],
    },
    comment: {
      type: String,
      required: [true, "Please provide a review text"],
    },

    // Relationships
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    farmer: {
      // Redundant but good for performance (Fetch all reviews for a Farmer)
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    order: {
      // PROOF OF PURCHASE
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    // Media
    images: [String], // Optional: "The yam was rotten inside" (Proof)
  },
  { timestamps: true },
);

// === 1. PREVENT SPAM ===
// A user can only leave ONE review per product per order.
ReviewSchema.index({ product: 1, user: 1, order: 1 }, { unique: true });

// === 2. SMART AGGREGATION (The "Pro" Feature) ===
// We don't want to calculate "Average Rating" every time someone visits a page.
// We calculate it ONCE when a review is saved, and store the result on the Product/Farmer.

ReviewSchema.statics.calculateAverageRating = async function (
  productId,
  farmerId,
) {
  const stats = await this.aggregate([
    {
      $match: { product: productId },
    },
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        numOfReviews: { $sum: 1 },
      },
    },
  ]);

  // Update Product Stats
  try {
    await mongoose.model("Product").findByIdAndUpdate(productId, {
      averageRating: stats[0]?.averageRating || 0,
      numOfReviews: stats[0]?.numOfReviews || 0,
    });
  } catch (error) {
    console.error(error);
  }

  // OPTIONAL: You can also aggregate for the Farmer here
  // (Calculate average of ALL reviews where farmer == farmerId)
};

// Call calculation after saving
ReviewSchema.post("save", function () {
  this.constructor.calculateAverageRating(this.product, this.farmer);
});

// Call calculation after deleting/updating
ReviewSchema.post(/^findOneAnd/, function (doc) {
  if (doc) {
    doc.constructor.calculateAverageRating(doc.product, doc.farmer);
  }
});

module.exports = mongoose.model("Review", ReviewSchema);
