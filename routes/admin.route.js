import Router from "express";
import { getPendingFarmers, updateFarmerStatus } from "../controllers/admin.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { isAdmin } from "../middlewares/admin.middleware.js";

const adminRouter = Router()

adminRouter.get("/farmers/pending", verifyToken, isAdmin, getPendingFarmers);
adminRouter.patch("/farmers/:farmerId/status", verifyToken, isAdmin, updateFarmerStatus);

export default adminRouter;
