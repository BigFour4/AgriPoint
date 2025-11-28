import Router from "express";
import { registerFarmer } from "../controllers/farmer.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import multer from "multer";

const upload = multer({ dest: "uploads/" });

const farmerRouter = Router();
farmerRouter.post(
  "/farmer/onboard",
  verifyToken,
  upload.array("verification_docs", 5),
  registerFarmer,
);

export default farmerRouter;
