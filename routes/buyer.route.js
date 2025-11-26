import Router from "express";
import { verifyToken, isBuyer } from '../middlewares/auth.middleware.js';
import { getBuyerProfile,
    putBuyerProfile,
    patchBuyerProfile } from "../controllers/buyer.controller.js";

const buyerRouter = Router()

buyerRouter.get("/me", verifyToken, isBuyer, getBuyerProfile);
buyerRouter.put("/me", verifyToken, isBuyer,  putBuyerProfile);
buyerRouter.patch("/me", verifyToken, isBuyer, patchBuyerProfile);

export default buyerRouter;
