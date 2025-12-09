import Router from "express";
import { onboardFarmer } from "../controllers/farmer.controller.js";
import { getMyInventory } from "../controllers/product.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { upload } from "../config/cloudinary.js";

const farmerRouter = Router();
farmerRouter.post(
  "/farmer/onboard",
  verifyToken,
  upload.fields([
    { name: "idCard", maxCount: 1 },
    { name: "farmProof", maxCount: 1 },
  ]),
  onboardFarmer,
);

farmerRouter.get("/farmer/products", verifyToken, getMyInventory);
export default farmerRouter;
