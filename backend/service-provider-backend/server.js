import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import nodemailer from "nodemailer";
import authRoutes from "./auth.js";
import regRoutes from "./reg.js";
import {
  upload,
  handleBooking,
  getAllBookings,
  getBookingById,
  providerRespond,
  acceptProvider,
  updateJobStatus,
  rateBooking
} from "./booking.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ✅ MongoDB Connection
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/service_seeker_db";
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ✅ Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use("/api", regRoutes);
app.use("/api/auth", authRoutes);

// ✅ HTTP + Socket.IO setup
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// ✅ Socket.IO Logic
io.on("connection", (socket) => {
  console.log("✅ Client connected:", socket.id);

  socket.on("joinRoom", (serviceSeekerId) => {
    socket.join(serviceSeekerId);
    console.log(`✅ Service Seeker joined room: ${serviceSeekerId}`);
  });

  // Listen when a provider accepts a job
  socket.on("providerAccepted", (data) => {
    const { jobId, providerInfo, serviceSeekerId } = data;
    console.log("✅ Provider accepted job:", data);

    // Notify the service seeker in their room
    if (serviceSeekerId) {
      io.to(serviceSeekerId).emit("jobAcceptedNotification", {
        jobId,
        providerInfo,
      });
    }

    // Also broadcast to ProviderMatchingScreen if needed
    io.emit("jobAcceptedNotification", {
      jobId,
      providerInfo,
    });
  });

  socket.on("disconnect", () => {
    console.log("✅ Client disconnected:", socket.id);
  });
});

// ✅ Routes
app.get("/", (req, res) => {
  res.json({ message: "✅ Service Seeker Backend Running" });
});

// Booking Routes - GET endpoints
app.get("/api/bookings", getAllBookings);
app.get("/api/bookings/:id", getBookingById);

// Jobs Routes - Alias for bookings (for frontend consistency)
app.get("/api/jobs", getAllBookings);
app.get("/api/jobs/:id", getBookingById);

// POST /api/jobs - Create new job
app.post("/api/jobs", upload.single("image"), async (req, res) => {
  console.log("📝 Received POST /api/jobs request");
  console.log("📝 Request body:", JSON.stringify(req.body, null, 2));

  await handleBooking(req, res);
  
  const newJob = req.body;
  console.log("✅ Job created successfully");

  // Notify all providers in real-time
  io.emit("newJobAvailable", newJob);
});

// POST /api/bookings - Create new booking (alternate endpoint)
app.post("/api/bookings", upload.single("image"), async (req, res) => {
  console.log("📝 Received POST /api/bookings request");
  console.log("📝 Request body:", JSON.stringify(req.body, null, 2));

  await handleBooking(req, res);

  const newJob = req.body;
  console.log("✅ Booking created successfully");

  // Notify all providers in real-time
  io.emit("newJobAvailable", newJob);

  // Emit new booking event
  if (req.body.serviceSeekerId) {
    io.to(req.body.serviceSeekerId).emit("newBooking", req.body);
  }
});

// Provider responds to job
app.post("/api/bookings/:id/respond", providerRespond);

// Seeker accepts provider
app.put("/api/bookings/:id/accept-provider", acceptProvider);

// Update job status (provider progress)
app.put("/api/bookings/:id/status", updateJobStatus);

// Rate booking
app.post("/api/bookings/:id/rate", rateBooking);

// ✅ Start Server with Error Handling
server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Listening on 0.0.0.0:${PORT}`);
  console.log(`🔗 Also accessible at http://192.168.18.20:${PORT}`);
});

// Error handler for server listen
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Error: Port ${PORT} is already in use. Please:
      1. Close other applications using port ${PORT}
      2. Change the PORT in .env file
      3. Use: lsof -i :${PORT} (on Linux/Mac) or netstat -ano | findstr :${PORT} (on Windows)`);
    process.exit(1);
  } else {
    console.error("❌ Server error:", err);
    process.exit(1);
  }
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("❌ Uncaught Exception:", err);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});
