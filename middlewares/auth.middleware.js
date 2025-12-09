import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";
import { CustomResponse } from "../utils/response.js";

export const verifyToken = (req, res, next) => {
  const response = new CustomResponse(res);

  console.log("--- AUTH DEBUG ---");
  console.log("1. Origin:", req.headers.origin);
  console.log("2. Cookies Object:", req.cookies);
  console.log("3. Raw Cookie Header:", req.headers.cookie);
  console.log("------------------");

  const token = req.cookies.token;

  if (!token) {
    console.log("No token found in cookies");
    return response.error(401, "No token provided");
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, role }

    next();
  } catch (err) {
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
