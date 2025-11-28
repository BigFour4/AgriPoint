import Router from "express";
import { verifyToken } from "../middlewares/auth.middleware.js";
import { onboard } from "../controllers/logistics.controller.js";

const logisticsRouter = Router();

logisticsRouter.post("/logistics/onboard", verifyToken, onboard);

export default logisticsRouter;
