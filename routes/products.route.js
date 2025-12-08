import {
  createProduct,
  getProducts,
  getProductById,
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

productRouter.get("/products/:id", getProductById);
productRouter.get("/products/", getProducts);

export default productRouter;
