
import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";
import createAdmin from "./utils/createAdmin.js";
import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";
import shipmentRoutes from "./routes/shipmentRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import agentRoutes from "./routes/agentRoutes.js";
import telecallerClientRoutes from "./routes/telecallerClientRoutes.js";
import countryRoutes from "./routes/countryRoutes.js";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.join(__dirname, ".env")
});

const app = express();

// Middleware
app.use((req, res, next) => {
  const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";
  if (req.headers.origin === allowedOrigin) {
    res.header("Access-Control-Allow-Origin", allowedOrigin);
    res.header("Access-Control-Allow-Credentials", "true");
    res.header(
      "Access-Control-Allow-Methods",
      "GET,POST,PUT,PATCH,DELETE,OPTIONS"
    );
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TranStake API is running successfully"
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/shipments", shipmentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/agents", agentRoutes);
app.use("/api/telecaller-clients", telecallerClientRoutes);
app.use("/api/countries", countryRoutes);

// React Frontend Build Path
const frontendPath = path.resolve(__dirname, "../frontend/dist");

// Serve React static files
app.use(express.static(frontendPath));

// React Router fallback
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    return next();
  }

  if (req.method !== "GET") {
    return next();
  }

  res.sendFile(
    path.join(frontendPath, "index.html"),
    (error) => {
      if (error) {
        next(error);
      }
    }
  );
});

// Error Handler
app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(error.status || 500).json({
    success: false,
    message: "Internal Server Error"
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    await createAdmin();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`TranStake Server running on port ${PORT}`);
      console.log("Frontend hosting enabled");
      console.log("MongoDB connected");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
