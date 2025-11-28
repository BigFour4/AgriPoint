import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { DB } from "./database/mongodb.js";
import { PORT } from "./config/env.js";
import authRouter from "./routes/user.auth.route.js";
import farmerRouter from "./routes/farmer.route.js";
import adminRouter from "./routes/admin.route.js";
import buyerRouter from "./routes/buyer.route.js";
import logisticsRouter from "./routes/logistics.route.js";
// import { CustomResponse } from "./utils/response.js";

const app = express();
app.use(cookieParser());
(app.use(
  cors({
    origin: `http://localhost:${PORT}`,
    credentials: false,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["contenty-Type", "Authorization"],
  }),
),
  app.use(express.urlencoded({ extended: true })));
app.use(express.json());

// app.use("/", (_, res) => {
//   const response = new CustomResponse(res);
//   return response.success(200, "All services running", {
//     apiVersion: "1.0.0",
//   });
// });

//Router to signup and signin
app.use("/api/v1", authRouter);

//Farmers path
app.use("/api/v1", farmerRouter);

//admin path
app.use("/api/v1", adminRouter);

//Buyer path
app.use("/api/v1", buyerRouter);

//Logistics path
app.use("/api/v1", logisticsRouter);

app.listen(PORT, () => {
  DB();
  console.log("Server is running on port: ", PORT);
});
