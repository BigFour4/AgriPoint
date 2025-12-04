const Product = require("../models/product.model.js");

// 1. CREATE PRODUCT (Farmer)
exports.createProduct = async (req, res) => {
  try {
    // Only Verified Farmers can create
    if (req.user.role !== "farmer")
      return res
        .status(403)
        .json({ message: "Only farmers can list products" });

    // The auth middleware (protect) ensures req.user is set
    // You might want to check req.user.status === 'verified' here too

    const newProduct = await Product.create({
      ...req.body,
      farmer: req.user.id,
    });

    res.status(201).json({ success: true, product: newProduct });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. GET ALL PRODUCTS (Marketplace with Filters)
exports.getProducts = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice } = req.query;

    // Build Query
    let query = { isActive: true, status: { $ne: "Out of Stock" } }; // Only show available items

    if (category && category !== "All") {
      query.category = category;
    }

    if (search) {
      query.name = { $regex: search, $options: "i" }; // Case-insensitive search
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(query)
      .populate(
        "farmer",
        "firstName lastName farmerDetails.rating farmerDetails.farmName verification.status",
      ) // Get Farmer details
      .sort({ createdAt: -1 });

    res.json({ success: true, count: products.length, data: products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. GET SINGLE PRODUCT
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "farmer",
      "firstName lastName farmerDetails location",
    ); // Populate farmer info for "Trust Card"

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. GET MY PRODUCTS (Farmer Dashboard)
exports.getMyInventory = async (req, res) => {
  try {
    const products = await Product.find({ farmer: req.user.id });
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
