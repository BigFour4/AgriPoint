import {Router} from "express";
import {
  acceptDelivery,
  pickupOrder,
  deliverOrder,
  myDeliveries,
  availableOrders,
} from "../controllers/delivery.controller.js";

import { verifyToken,
        isDriver,
 } from "../middlewares/auth.middleware.js";


const deliveryRouter = Router();
``
// DRIVER sees available jobs
deliveryRouter.get("/available", verifyToken, isDriver, availableOrders);

// DRIVER accepts a job
deliveryRouter.put("/accept/:orderId", verifyToken, isDriver, acceptDelivery);

// DRIVER picks up order
deliveryRouter.put("/pickup/:orderId", verifyToken, isDriver, pickupOrder);

// DRIVER delivers order
deliveryRouter.put("/deliver/:orderId", verifyToken, isDriver, deliverOrder);

// DRIVER sees all assigned deliveries
deliveryRouter.get("/my-deliveries", verifyToken, isDriver, myDeliveries);

export default deliveryRouter;
