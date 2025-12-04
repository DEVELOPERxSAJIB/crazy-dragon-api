// Load environment variables FIRST
require("dotenv").config({ quiet: true });
require("colors");

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const createError = require("http-errors");
const session = require("express-session");
const passport = require("./config/passport");
// const rateLimit = require("express-rate-limit");

const app = express();

const path = require("path");
const { errorResponse } = require("./controller/responseController");
const authRoute = require("./routes/authRouter");
const productRoute = require("./routes/productRouter");
const cartRoute = require("./routes/cartRouter");
const orderRoute = require("./routes/orderRouter");
const paymentRoute = require("./routes/paymentRouter");
const reviewRoute = require("./routes/reviewRouter");
const notificationRoute = require("./routes/notificationRouter");
const walletRoute = require("./routes/walletRouter");
const analyticsRoute = require("./routes/analyticsRouter");
const userRoute = require("./routes/userRouter");
const storeRoute = require("./routes/storeRouter");

const ___dirname = path.resolve();

// init JSON middleware for express
app.use(
  cors({
    origin: process.env.DOMAIN.split(","),
    credentials: true,
  })
);
// const rateLimiter = rateLimit({
//   windowMS: 1 * 60 * 1000,
//   max: 50,
//   message: "Too many request from this IP",
// });
// app.use(rateLimiter);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Session middleware for Passport
app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-secret-key-here",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "PRODUCTION",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  })
);

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// static folder
app.use("/public", express.static("public"));

// app routes
app.use("/api/v1/auth", authRoute);
app.use("/api/v1", productRoute);
app.use("/api/v1/cart", cartRoute);
app.use("/api/v1/orders", orderRoute);
app.use("/api/v1/payment", paymentRoute);
app.use("/api/v1/reviews", reviewRoute);
app.use("/api/v1/notifications", notificationRoute);
app.use("/api/v1/wallet", walletRoute);
app.use("/api/v1/analytics", analyticsRoute);
app.use("/api/v1/users", userRoute);
app.use("/api/v1/stores", storeRoute);

// Health check endpoint for Render.com and monitoring
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Crazy Dragon API is running",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// API health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    server: "operational",
    database: "connected",
    timestamp: new Date().toISOString(),
  });
});

// if (process.env.NODE_ENV === "PRODUCTION") {
//   app.use(express.static(path.join(___dirname, "client", "dist")));

//   app.get("*", (req, res) =>
//     res.sendFile(path.join(___dirname, "client", "dist", "index.html"))
//   );
// }

// Client error handling
app.use((req, res, next) => {
  next(createError(404, "Router Not Found"));
});

// server error handling
app.use((err, req, res, next) => {
  // Handle different error types
  let statusCode = 500;
  let message = "Internal server error";

  if (err.status || err.statusCode) {
    statusCode = err.status || err.statusCode;
    message = err.message || message;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid data format";
  } else if (err.name === "MongoError" || err.name === "MongoServerError") {
    statusCode = 500;
    message = "Database error";
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  } else if (err.name === "EmailServiceError") {
    statusCode = 503;
    message = err.message;
  } else if (err.message) {
    message = err.message;
  }

  // Only log errors that are not expected (exclude 401 and 404 for cleaner logs)
  if (statusCode !== 401 && statusCode !== 404) {
    // Simple error logging - only status code and message
    if (process.env.NODE_ENV === "DEVELOPMENT") {
      console.error(`❌ ${statusCode}: ${message}`);
    }
  }

  // Simple error response with only message and status code
  const errorResponse = {
    success: false,
    message,
  };

  return res.status(statusCode).json(errorResponse);
});

// module exports
module.exports = app;
