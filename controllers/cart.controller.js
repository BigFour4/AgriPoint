import Cart from "../models/cart.model.js";
import mongoose from "mongoose";
import { Product } from "../models/product.model.js";
import { CustomResponse } from "../utils/response.js";

// === 1. GET CART (With Product Details) ===
export const getCart = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate({
      path: "items.product",
      select: "name price images quantity unit isActive", // Only get what we need
    });

    if (!cart) {
      // Return empty structure if no cart exists yet
      return response.success(200, "Cart is empty", { items: [], total: 0 });
    }

    // Filter out null products (in case a product was deleted by farmer)
    cart.items = cart.items.filter((item) => item.product !== null);

    // Calculate Total Price on the fly
    const totalAmount = cart.items.reduce((acc, item) => {
      return acc + item.product.price * item.quantity;
    }, 0);

    return response.success(200, "Cart fetched", {
      _id: cart._id,
      items: cart.items,
      totalAmount,
    });
  } catch (error) {
    console.error("Get Cart Error:", error);
    return response.error(500, "Failed to fetch cart");
  }
};

// === 2. ADD TO CART ===
export const addToCart = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    const { productId, quantity } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return response.error(400, "Invalid Product ID format");
    }

    const qty = Number(quantity);

    // A. Validate Product & Stock
    const product = await Product.findById(productId);
    if (!product) return response.error(404, "Product not found");

    if (product.quantity < qty) {
      return response.error(400, `Only ${product.quantity} units available.`);
    }

    // B. Find or Create Cart
    let cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      // Create new cart if it doesn't exist
      cart = await Cart.create({
        user: req.user.id,
        items: [{ product: productId, quantity: qty, farmer: product.farmer }],
      });
    } else {
      // Check if product already exists in cart
      const itemIndex = cart.items.findIndex(
        (item) => item.product.toString() === productId,
      );

      if (itemIndex > -1) {
        // Product exists: Update quantity
        const newQuantity = cart.items[itemIndex].quantity + qty;

        // Check stock again for the combined total
        if (product.quantity < newQuantity) {
          return response.error(
            400,
            `Cannot add more. You already have ${cart.items[itemIndex].quantity} in cart.`,
          );
        }

        cart.items[itemIndex].quantity = newQuantity;
      } else {
        // Product is new: Push to array
        cart.items.push({
          product: productId,
          quantity: qty,
          farmer: product.farmer,
        });
      }
      await cart.save();
    }

    return response.success(200, "Item added to cart", cart);
  } catch (error) {
    console.error("Add to Cart Error:", error);
    return response.error(500, "Failed to add item");
  }
};

// === 3. UPDATE QUANTITY ===
export const updateCartItem = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    const { quantity } = req.body; // New desired quantity (e.g., 5)
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return response.error(400, "Invalid Product ID format");
    }
    // A. Validate Input
    if (quantity < 1) return response.error(400, "Quantity must be at least 1");

    // B. Find Cart
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return response.error(404, "Cart not found");

    // C. Find Item
    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId,
    );

    if (itemIndex === -1) return response.error(404, "Item not found in cart");

    // D. Check Real-time Stock (Crucial!)
    const product = await Product.findById(productId);
    if (!product) return response.error(404, "Product no longer exists");

    if (product.quantity < quantity) {
      return response.error(
        400,
        `Max quantity available is ${product.quantity}`,
      );
    }

    // E. Update & Save
    cart.items[itemIndex].quantity = quantity;
    await cart.save();

    return response.success(200, "Cart updated", cart);
  } catch (error) {
    return response.error(500, "Failed to update cart");
  }
};

// === 4. REMOVE ITEM ===
export const removeFromCart = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return response.error(400, "Invalid Product ID format");
    }

    const cart = await Cart.findOneAndUpdate(
      { user: req.user.id },
      { $pull: { items: { product: productId } } }, // Mongo atomic pull
      { new: true }, // Return updated cart
    ).populate("items.product");

    return response.success(200, "Item removed", cart);
  } catch (error) {
    return response.error(500, "Failed to remove item");
  }
};

// === 5. CLEAR ENTIRE CART ===
export const clearCart = async (req, res) => {
  const response = new CustomResponse(res);
  try {
    await Cart.findOneAndDelete({ user: req.user.id });
    return response.success(200, "Cart cleared");
  } catch (error) {
    return response.error(500, "Failed to clear cart");
  }
};
