import { Router } from "express";
import { signup, signin } from "../controllers/user.auth.controller.js";
import multer from "multer";

// Configure multer for avatar upload
const upload = multer({ dest: "uploads/" });

const authRouter = Router();

// POST /auth/register — user signup
authRouter.post("/auth/signup", upload.single("avatar"), signup);

// POST /auth/login — user signin
authRouter.post("/auth/login", signin);

export default authRouter;
