import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
} from "../controllers/product.controller.js";
import express from "express";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { upload } from "../config/cloudinary.js";

const productRouter = express.Router();

productRouter.post(
  "/product/add",
  verifyToken,
  upload.array("images", 4),
  createProduct,
);

productRouter.put(
  "/product/:id",
  verifyToken,
  upload.array("images", 4),
  updateProduct,
);
productRouter.get("/products/:id", getProductById);
productRouter.get("/products/", getProducts);

export default productRouter;
