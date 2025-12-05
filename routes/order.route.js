import express from "express";
import { verifyToken, isBuyer } from "../middlewares/auth.middleware.js";
import { initializePayment } from "../controllers/checkout.controller.js";

const orderRouter = express.Router();

orderRouter.post("/order/checkout", verifyToken, isBuyer, initializePayment);

export default orderRouter;
