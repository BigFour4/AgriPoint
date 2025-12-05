import express from "express";
import { verifyToken, isBuyer } from "../middlewares/auth.middleware.js";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../controllers/cart.controller.js";

const cartRouter = express.Router();

cartRouter.get("/cart", verifyToken, isBuyer, getCart);
cartRouter.post("/cart", verifyToken, isBuyer, addToCart);
cartRouter.patch("/cart/:productId", verifyToken, isBuyer, updateCartItem);
cartRouter.delete("/cart/:productId", verifyToken, isBuyer, removeFromCart);
cartRouter.delete("/cart/", verifyToken, isBuyer, clearCart);
export default cartRouter;
