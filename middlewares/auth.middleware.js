import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";

export const verifyToken = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, role }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Expired token" });
  }
};

// buyer middleware

export const isBuyer = (req, res, next) => {
  if (req.user?.role !== "buyer") {
    return res
      .status(403)
      .json({ message: "Access restricted to buyers only" });
  }
  next();
};
