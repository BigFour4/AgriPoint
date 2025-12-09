import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";
import { CustomResponse } from "../utils/response.js";

export const verifyToken = (req, res, next) => {
  const response = new CustomResponse(res);
  const token = req.cookies.token;

  if (!token) return response.error(401, "No token provided");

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

// Logistic Middleware

export const isDriver = (req, res, next) => {
  const response = new CustomResponse(res);
  if (req.user?.role !== "logistics") {
    return response.error(401, "Access restricted to drivers only");
  }
  next();
};

