import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,  // e.g., "Rice", "Gari"
  },
  description: {
    type: String,
    trim: true,  // optional extra info
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
  },
  unit: {
    type: String,
    required: true,  // e.g., "kg", "bag", "bundle"
  },
  stock: {
    type: Number,
    default: 0
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',   // link to category like "Grains", "Roots & Tubers"
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Optional: auto-generate slug from name
collectionSchema.pre('save', function(next) {
  if (!this.slug && this.name) {
    this.slug = this.name.toLowerCase().replace(/ /g, '-');
  }
  next();
});

const Collections = mongoose.model('Collections', collectionSchema);
export default Collections