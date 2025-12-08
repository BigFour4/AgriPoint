import Router from "express";
import { verifyToken, isBuyer } from "../middlewares/auth.middleware.js";
import {
  getBuyerProfile,
  putBuyerProfile,
  patchBuyerProfile,
} from "../controllers/buyer.controller.js";

const buyerRouter = Router();

buyerRouter.get("/buyer", verifyToken, isBuyer, getBuyerProfile);
buyerRouter.put("/buyer", verifyToken, isBuyer, putBuyerProfile);
buyerRouter.patch("/buyer", verifyToken, isBuyer, patchBuyerProfile);

export default buyerRouter;
