import mongoose from "mongoose";

const ReviewSchema = new mongoose.Schema({
  title: { 
    type: String,
    trim: true,
    maxLength: [100, "Review title cannot be more than 100 characters"]
  }, 

  rating: {
    type: Number,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5'],
    required: true
  }, 

  comment: {
    type: String,
    required: true,
    maxLength: [1000, 'Review comment cannot be more than 1000 characters']
  },

  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

}, { timestamps: true });

// Prevent a user reviewing same product twice
ReviewSchema.index({ product: 1, user: 1 }, { unique: true });


// STATIC METHOD — compute avg rating + review count
ReviewSchema.statics.getAverageRating = async function (productId) {
  const result = await this.aggregate([
    { $match: { product: productId }},
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        numberOfReviews: { $sum: 1 }
      }
    }
  ]);

  try {
    await mongoose.model("Product").findByIdAndUpdate(productId, {
      averageRating: result[0] ? result[0].averageRating.toFixed(1) : 0,
      numberOfReviews: result[0] ? result[0].numberOfReviews : 0
    });
  } catch (err) {
    console.error("Error updating average rating:", err);
  }
};

// Run calculation after review save
ReviewSchema.post("save", function () {
  this.constructor.getAverageRating(this.product);
});

// Run calculation after deletion
ReviewSchema.post("findOneAndDelete", function (doc) {
  if (doc) this.getAverageRating(doc.product);
});

const Review = mongoose.model("Review", ReviewSchema);
export default Review;
