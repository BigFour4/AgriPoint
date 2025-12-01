import mongoose from "mongoose";

const productSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true
    },

    description: {
        type: String,
    },

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true,
        validate: {
            validator: async function (v) {
                if (!mongoose.Types.ObjectId.isValid(v)) return false;
                const exists = await mongoose.model("Category").exists({ _id: v });
                return !!exists;
            },
            message: props => `Category with ID '${props.value}' does not exist.`
        }
    },

    collections: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Collection",
            validate: {
                validator: mongoose.Types.ObjectId.isValid,
                message: props => `Collection with ID '${props.value}' does not exist.`
            }
        }
    ],

    images: [
        {
            url: String,
            public_id: String
        }
    ],

    isFeatured: {
        type: Boolean,
        default: false
    },

    searchTags: [String],

    slug: {
        type: String,
        required: true,
        unique: true
    },

    averageRating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
    }

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual populate for product reviews
productSchema.virtual("reviews", {
    ref: "Review",
    localField: "_id",
    foreignField: "product",
    justOne: false
});

const Product = mongoose.model("Product", productSchema);
export default Product;
