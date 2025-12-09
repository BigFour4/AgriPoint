import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";
import { CustomResponse } from "../utils/response.js";
import User from "../models/user.model.js";

export const verifyToken = async (req, res, next) => {
  const response = new CustomResponse(res);
  const token = req.cookies.token;

  if (!token) return response.error(401, "No token provided");

  // 🔍 DEBUG 1: Verify the Token
  console.log("--- TOKEN VERIFICATION START ---");
  console.log("Secret Length:", JWT_SECRET ? JWT_SECRET.length : "MISSING");

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    console.log("Token Decoded:", decoded);

    // 🔍 DEBUG 2: Find the User
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      console.error("User not found in DB with ID:", decoded.id);
      return response.error(404, "User not found");
    }

    console.log("✅ User Found:", user.email);
    console.log("--------------------------------");

    req.user = decoded; // { id, role }
    next();
  } catch (err) {
    console.error("❌ AUTH ERROR:", error.message);
    return response.error(401, "Expired token");
  }
};

// buyer middleware

export const isBuyer = (req, res, next) => {
  const response = new CustomResponse(res);
  if (req.user?.role !== "buyer") {
    return response.error(401, "Access restricted to buyers only");
  }
  next();
};
