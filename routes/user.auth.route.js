import { Router } from "express";
import {
  signup,
  signin,
  authDetails,
} from "../controllers/user.auth.controller.js";
import { verifyToken } from "../middlewares/auth.middleware.js";
import multer from "multer";
import { CustomResponse } from "../utils/response.js";

// Configure multer for avatar upload
const upload = multer({ dest: "uploads/" });

const authRouter = Router();

// POST /auth/register — user signup
authRouter.post("/auth/signup", upload.single("avatar"), signup);

// POST /auth/login — user signin
authRouter.post("/auth/login", signin);
authRouter.get("/auth/me", verifyToken, authDetails);

authRouter.get("/logout", (_, res) => {
  const response = new CustomResponse(res);
  res.cookie("token", "", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    expires: new Date(0),
    path: "/",
    domain:process.env.COOKIE_DOMAIN||undefined
  });

  return response.success(200, "Logged out successfully");
});

export default authRouter;
