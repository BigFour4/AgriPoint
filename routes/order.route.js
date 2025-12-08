import express from "express";
import { verifyToken, isBuyer } from "../middlewares/auth.middleware.js";
import {
  initializePayment,
  checkPaymentStatus,
} from "../controllers/checkout.controller.js";

const orderRouter = express.Router();

orderRouter.post("/order/checkout", verifyToken, isBuyer, initializePayment);
orderRouter.get("/order/status/:reference", checkPaymentStatus);

export default orderRouter;
