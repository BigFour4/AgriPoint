import express from "express";
import cors from "cors";
import fs from "fs";
import https from "https";
import cookieParser from "cookie-parser";
import { DB } from "./database/mongodb.js";
import { PORT, FRONTEND, NODE_ENV, CERT_PATH, KEY_PATH } from "./config/env.js";

import authRouter from "./routes/user.auth.route.js";
import farmerRouter from "./routes/farmer.route.js";
import adminRouter from "./routes/admin.route.js";
import buyerRouter from "./routes/buyer.route.js";
import logisticsRouter from "./routes/logistics.route.js";
import productsRouter from "./routes/products.route.js";
import orderRouter from "./routes/order.route.js";
import cartRouter from "./routes/cart.route.js";
import webhookRoutes from "./routes/webhook.routes.js";

const app = express();

// Trust proxy if behind reverse proxy (for cookies and HTTPS detection)
app.set("trust proxy", true);

app.use(cookieParser());
app.use(
  cors({
    origin: FRONTEND,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/v1", authRouter);
app.use("/api/v1", farmerRouter);
app.use("/api/v1", adminRouter);
app.use("/api/v1", buyerRouter);
app.use("/api/v1", logisticsRouter);
app.use("/api/v1", productsRouter);
app.use("/api/v1", orderRouter);
app.use("/api/v1", cartRouter);
app.use("/api/v1", webhookRoutes);

app.get("/api/v1/debug-connection", (req, res) => {
  res.json({
    protocol: req.protocol, // Should be "https"
    secure: req.secure, // Should be true
    ip: req.ip,
    headers: req.headers["x-forwarded-proto"], // Should be "https"
  });
});

// DB connection
DB();

// ====== SERVER START ====== //
if (NODE_ENV === "development") {
  // Local dev with self-signed HTTPS
  const key = fs.readFileSync(KEY_PATH || "./cert/key.pem");
  const cert = fs.readFileSync(CERT_PATH || "./cert/cert.pem");

  https.createServer({ key, cert }, app).listen(PORT, () => {
    console.log(`Dev server running with HTTPS on port ${PORT}`);
  });
} else {
  // Production - assume HTTPS is handled by proxy or real cert
  app.listen(PORT, () => {
    console.log(`Production server running on port ${PORT}`);
  });
}
