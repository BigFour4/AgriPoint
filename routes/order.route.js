import express from "express";
import { verifyToken, isBuyer } from "../middlewares/auth.middleware.js";
import { getOrders, getOrderByRef } from "../controllers/order.controller.js";
import {
  initializePayment,
  checkPaymentStatus,
} from "../controllers/checkout.controller.js";

const orderRouter = express.Router();

orderRouter.post("/order/checkout", verifyToken, isBuyer, initializePayment);
orderRouter.get("/order/status/:reference", checkPaymentStatus);
orderRouter.get("/orders/", verifyToken, getOrders);
orderRouter.get("/orders/:paymentRef", verifyToken, getOrderByRef);

export default orderRouter;
