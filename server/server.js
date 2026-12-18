// server/server.js
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const path = require("path");
require("dotenv").config();

const { connectDB, disconnectDB } = require("./config/db");
const { errorHandler } = require("./middleware/errorHandler");
const { sanitizeRequest } = require("./middleware/sanitize");

function validateProductionEnv() {
  if (process.env.NODE_ENV !== "production") return;
  const required = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];
  const missing = required.filter((k) => !process.env[k] || !process.env[k].trim());
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
  }
  if (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.includes("replace_with")) {
    throw new Error("JWT_SECRET must be a strong random secret (>= 32 chars) in production.");
  }
  if (process.env.PAYMENT_PROVIDER === "razorpay") {
    const rzpMissing = ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"].filter(
      (k) => !process.env[k]
    );
    if (rzpMissing.length > 0) {
      throw new Error(`PAYMENT_PROVIDER=razorpay requires: ${rzpMissing.join(", ")}`);
    }
  }
}

validateProductionEnv();

const app = express();
app.set("trust proxy", 1);

// ── Database ──────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  connectDB().catch((err) => {
    console.error("Failed initial MongoDB connection:", err.message);
  });
}

// ── Security middleware ───────────────────────────────────
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// ── Rate limiting ─────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: "Too many auth attempts, please try again later." },
});
app.use("/api/", limiter);
app.use("/api/auth/", authLimiter);

// ── Body parsing (capture rawBody for Razorpay webhook verification) ──
app.use(
  express.json({
    limit: "10mb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(sanitizeRequest);

// ── Request logging ───────────────────────────────────────
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// ── Static uploads ────────────────────────────────────────
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── API Routes ────────────────────────────────────────────
app.use("/api/health", require("./routes/health"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/skills", require("./routes/skills"));
app.use("/api/gigs", require("./routes/gigs"));
app.use("/api/saved-gigs", require("./routes/savedGigs"));
app.use("/api/profiles", require("./routes/profiles"));
app.use("/api/portfolio", require("./routes/portfolio"));
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/availability", require("./routes/availability"));
app.use("/api/verification", require("./routes/verification"));
app.use("/api/applications", require("./routes/applications"));
app.use("/api/contracts", require("./routes/contracts"));
app.use("/api/deliverables", require("./routes/deliverables"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/dashboards", require("./routes/dashboards"));
app.use("/api/ai", require("./routes/ai"));
app.use("/api/reports", require("./routes/reports"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/settings", require("./routes/settings"));

// ── 404 ───────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// ── Centralized Error Handler ─────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`\n🚀 CampusGig API running on http://localhost:${PORT}`);
    console.log(`📋 Environment: ${process.env.NODE_ENV || "development"}\n`);
  });

  const gracefulShutdown = (signal) => {
    console.log(`\nReceived ${signal}. Closing server gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

module.exports = app;
