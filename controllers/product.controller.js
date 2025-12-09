import { Product } from "../models/product.model.js";
import Farmer from "../models/farmer.model.js";
import { CustomResponse } from "../utils/response.js";
import Joi from "joi";
import { cloudinary } from "../config/cloudinary.js";
import mongoose from "mongoose";

const productSchema = Joi.object({
  name: Joi.string().min(3).required(),
  description: Joi.string().min(3).required(),
  category: Joi.string().min(3).required(),
  price: Joi.number().min(100).required(),
  quantity: Joi.number().min(1).required(),
  unit: Joi.string().min(3).required(),
});

export const createProduct = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const { error } = productSchema.validate(req.body);
    if (error) throw { status: 400, message: error.details[0].message };

    if (req.user.role !== "farmer") {
      throw { status: 403, message: "Access Denied" };
    }

    const currentUser = await Farmer.findOne({ userId: req.user.id });
    if (!currentUser) {
      throw { status: 404, message: "Farmer profile not found." };
    }

    if (currentUser.status !== "verified") {
      throw { status: 403, message: "Account not verified." };
    }

    const { name, category, price, quantity, unit, description } = req.body;

    let imageUrls = [];

    if (req.files && req.files.length > 0) {
      imageUrls = req.files.map((file) => file.path || file.secure_url);
    }

    if (imageUrls.length === 0) {
      throw { status: 404, message: "At least one image is required." };
    }

    const tags = [
      ...name.toLowerCase().split(" "),
      category.toLowerCase(),
      currentUser.farmName?.toLowerCase(),
    ].filter(Boolean);

    const newProduct = await Product.create({
      farmer: currentUser._id,
      name,
      description,
      category,
      price: Number(price),
      quantity: Number(quantity),
      unit,
      images: imageUrls,
      // tags: [...new Set(tags)], // Unique tags
      isActive: true,
    });

    return response.success(201, "Product listed successfully", newProduct);
  } catch (error) {
    console.error("Create Product Error:", error);

    // ROLLBACK: Delete uploaded images on error ===
    if (req.files && req.files.length > 0) {
      const deletePromises = req.files.map((file) =>
        cloudinary.uploader.destroy(file.filename),
      );
      await Promise.all(deletePromises);
    }
    const statusCode = error.status || 500;
    const message = error.message || "Something went wrong";

    return response.error(
      statusCode,
      message,
      statusCode === 500
        ? {
            error: error.message,
          }
        : null,
    );
  }
};

// GET ALL PRODUCTS (Marketplace with Filters)
export const getProducts = async (req, res) => {
  const response = new CustomResponse(res);

  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      page = 1,
      limit = 20,
      sort = "newest",
    } = req.query;

    const query = {
      isActive: true,
      status: { $ne: "Out of Stock" },
    };

    if (category && category !== "All") {
      query.category = category;
    }

    if (search) {
      const searchRegex = { $regex: search, $options: "i" };
      query.$or = [{ name: searchRegex }, { tags: searchRegex }];
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice && !isNaN(minPrice)) query.price.$gte = Number(minPrice);
      if (maxPrice && !isNaN(maxPrice)) query.price.$lte = Number(maxPrice);
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 },
    };
    const sortBy = sortOptions[sort] || sortOptions.newest;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("farmer", "farmName status")
        .sort(sortBy)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(query),
    ]);

    return response.success(200, "Products fetched successfully", {
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasNextPage: pageNum * limitNum < total,
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    console.error("Get Products Error:", error);
    return response.error(500, "Failed to fetch products", {
      error: error.message,
    });
  }
};

//  GET SINGLE PRODUCT
export const getProductById = async (req, res) => {
  const response = new CustomResponse(res);
  const { id } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return response.error(400, "Invalid Product ID format");
    }

    // 2. FETCH + INCREMENT VIEWS
    // We use findByIdAndUpdate to atomically add 1 to the view count.
    // If you don't have a 'views' field in your schema, change this to straight .findById()
    const product = await Product.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } }, // Increment view count by 1
      { new: true }, // Return the updated document
    )
      .populate({
        path: "farmer",
        select: "farmName status",
      })
      .lean();

    //  CHECK EXISTENCE
    if (!product) {
      return response.error(404, "Product not found");
    }

    //  FORMAT RESPONSE
    return response.success(200, "Product details fetched", product);
  } catch (error) {
    console.error("Get Product By ID Error:", error);
    return response.error(500, "Something went wrong", {
      error: error.message,
    });
  }
};

//  GET MY PRODUCTS (Farmer Dashboard)
export const getMyInventory = async (req, res) => {
  const response = new CustomResponse(res);

  if (req.user.role !== "farmer") {
    return response.error(403, "Access Denied");
  }

  try {
    const {
      page = 1,
      limit = 20,
      search,
      status, // e.g., 'Low Stock', 'Out of Stock'
    } = req.query;

    // 1. Base Query: Restrict to THIS farmer
    const query = { farmer: req.user.id };

    // 2. Add Search (Name search)
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    // 3. Add Status Filter (e.g., User clicks "Show Out of Stock")
    if (status) {
      query.status = status;
    }

    // 4. Pagination Math
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const skip = (pageNum - 1) * limitNum;

    // 5. PARALLEL EXECUTION
    // We run 3 distinct queries at the same time to feed the dashboard
    const [products, totalItems, stats] = await Promise.all([
      // A. The List (Paginated)
      Product.find(query)
        .sort({ createdAt: -1 }) // Newest first
        .skip(skip)
        .limit(limitNum)
        .select(
          "name category price quantity unit status images createdAt views",
        ) // Select only needed fields
        .lean(),

      // B. Total count for pagination
      Product.countDocuments(query),

      // C. Dashboard Stats (The "Robust" addition)
      // This aggregates the farmer's ENTIRE inventory to show top-level numbers
      Product.aggregate([
        { $match: { farmer: req.user.id } }, // Match strictly the farmer
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            totalValue: { $sum: { $multiply: ["$price", "$quantity"] } }, // Estimated inventory value
            lowStock: {
              $sum: {
                $cond: [{ $eq: ["$status", "Low Stock"] }, 1, 0],
              },
            },
            outOfStock: {
              $sum: {
                $cond: [{ $eq: ["$status", "Out of Stock"] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

    // Format stats (aggregate returns an array)
    const inventoryStats = stats[0] || {
      totalProducts: 0,
      totalValue: 0,
      lowStock: 0,
      outOfStock: 0,
    };

    return response.success(200, "Inventory fetched successfully", {
      products,
      stats: inventoryStats, // Useful for the top of the dashboard
      pagination: {
        total: totalItems,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalItems / limitNum),
      },
    });
  } catch (error) {
    console.error("Get Inventory Error:", error);
    return response.error(500, "Failed to fetch inventory", {
      error: error.message,
    });
  }
};
