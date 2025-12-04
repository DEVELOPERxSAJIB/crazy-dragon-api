const app = require("./app.js");
const connectDatabase = require("./config/connectDB.js");
const http = require("http");
const { Server } = require("socket.io");

// handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("❌ UNCAUGHT EXCEPTION! Server shutting down...".red);
  console.error("Error name:", err.name);
  console.error("Error message:", err.message);
  console.error("Stack trace:", err.stack);

  // Give the server a chance to close existing connections
  setTimeout(() => {
    console.log("🔥 Force shutting down after timeout...".red);
    process.exit(1);
  }, 5000);

  process.exit(1);
});

// config dotven
require("colors");
require("dotenv").config({ quiet: true });

// Validate critical environment variables
const validateEnvVars = () => {
  const requiredVars = ["MONGO_URI", "JWT_ACCESS_KEY"];
  const emailVars = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"];

  // Check critical vars
  const missing = requiredVars.filter((varName) => !process.env[varName]);
  if (missing.length > 0) {
    console.error(
      `❌ Missing critical environment variables: ${missing.join(", ")}`.bgRed
    );
    process.exit(1);
  }

  // Check email vars (warn but don't exit)
  const missingEmail = emailVars.filter((varName) => !process.env[varName]);
  if (missingEmail.length > 0) {
    console.warn(
      `⚠️  Email service may not work. Missing: ${missingEmail.join(", ")}`
        .bgYellow.black
    );
  }

  console.log("✅ Environment variables validated".green);
};

validateEnvVars();
connectDatabase();

const PORT = process.env.PORT || 5050;

// Create HTTP server
const server = http.createServer(app);

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.DOMAIN.split(","),
    credentials: true,
    methods: ["GET", "POST"],
  },
  pingTimeout: 60000,
});

// Store io instance in app for use in controllers
app.set("io", io);

// Socket.IO connection handling
io.on("connection", (socket) => {
  // User joins their personal room
  socket.on("join_user_room", (userId) => {
    socket.join(`user_${userId}`);
  });

  // Admin joins admin room
  socket.on("join_admin_room", () => {
    socket.join("admin_room");
    // Send confirmation back to client
    socket.emit("admin_room_joined", { success: true, socketId: socket.id });
  });

  // Kitchen staff joins kitchen room
  socket.on("join_kitchen_room", () => {
    socket.join("kitchen_room");
  });

  // Delivery staff joins delivery room
  socket.on("join_delivery_room", (deliveryStaffId) => {
    socket.join(`delivery_${deliveryStaffId}`);
  });

  // Leave rooms on disconnect
  socket.on("disconnect", () => {
    // Client disconnected silently
  });
});

// Start server
server.listen(PORT, () => {
  console.log(
    `server is running on port ${PORT} in ${process.env.NODE_ENV} mode`.bgBlue
  );
  console.log(`🔌 Socket.IO server is ready`.bgGreen);
});

// handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ UNHANDLED PROMISE REJECTION! Server shutting down...".red);
  console.error("Rejection reason:", reason);
  console.error("Promise:", promise);

  // Close server gracefully
  console.log("🔄 Closing HTTP server...".yellow);
  server.close((err) => {
    if (err) {
      console.error("Error during server close:", err);
    }
    console.log("✅ HTTP server closed.".green);
    process.exit(1);
  });

  // Force close after 10 seconds if graceful shutdown fails
  setTimeout(() => {
    console.error("🔥 Force shutting down after 10s timeout...".red);
    process.exit(1);
  }, 10000);
});
