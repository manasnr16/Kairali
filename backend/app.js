import "dotenv/config";
import express from "express";
import cors from "cors";
import "express-async-errors"; // lets async route handlers forward thrown errors to the error middleware below

import { connectDB } from "./db.js";
import usersRoutes from "./routes/users.js";
import otpRoutes from "./routes/otp.js";
import biodatasRoutes from "./routes/biodatas.js";
import premiumMembersRoutes from "./routes/premiumMembers.js";
import favouritesRoutes from "./routes/favourites.js";
import contactRequestsRoutes from "./routes/contactRequests.js";
import contactEnquiriesRoutes from "./routes/contactEnquiries.js";
import successStoriesRoutes from "./routes/successStories.js";
import uploadsRoutes from "./routes/uploads.js";
import adminRoutes from "./routes/admin.js";

const app = express();

// Vercel overwrites X-Forwarded-For with the real client address, so it can be
// trusted there (and only there) for rate limiting.
if (process.env.VERCEL) app.set("trust proxy", true);

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());

// Serverless-safe: connects once and reuses the cached connection on
// subsequent invocations instead of connecting per request.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    res.status(500).json({ message: "Database connection failed" });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "kairali-backend" });
});

app.get("/api", (req, res) => {
  res.send("Kairali Match Makers API is running");
});

app.use("/api", usersRoutes);
app.use("/api", otpRoutes);
app.use("/api", biodatasRoutes);
app.use("/api", premiumMembersRoutes);
app.use("/api", favouritesRoutes);
app.use("/api", contactRequestsRoutes);
app.use("/api", contactEnquiriesRoutes);
app.use("/api", successStoriesRoutes);
app.use("/api", uploadsRoutes);
app.use("/api", adminRoutes);

// Turns a thrown/rejected error into a JSON response instead of crashing the
// process or hanging the request. Internal details are logged, never returned.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  // Malformed ids / wrongly typed fields, and body-parser errors (bad JSON, too large).
  if (err.name === "CastError" || err.name === "ValidationError") {
    return res.status(400).json({ message: "Invalid request data" });
  }
  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: "Invalid request" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong on our side. Please try again." });
});

export default app;
