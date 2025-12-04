const mongoose = require("mongoose");
require("colors");

const connectDatabase = async () => {
  try {
    // Set mongoose options for better error handling and performance
    mongoose.set("strictQuery", false);

    const connect = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      maxPoolSize: 10, // Maintain up to 10 socket connections
      minPoolSize: 5, // Maintain minimum 5 socket connections
      maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
      bufferCommands: false, // Disable mongoose buffering
    });

    console.log(
      `✅ MongoDB Connected: ${connect.connection.host}`.bgGreen.white
    );

    // Handle connection events
    mongoose.connection.on("error", (err) => {
      console.error(`❌ MongoDB connection error: ${err.message}`.bgRed.white);
    });

    mongoose.connection.on("disconnected", () => {
      console.log("⚠️  MongoDB disconnected".bgYellow.black);
    });

    mongoose.connection.on("reconnected", () => {
      console.log("✅ MongoDB reconnected".bgGreen.white);
    });

    // Handle app termination
    process.on("SIGINT", async () => {
      try {
        await mongoose.connection.close();
        console.log(
          "✅ MongoDB connection closed through app termination".bgBlue.white
        );
        process.exit(0);
      } catch (error) {
        console.error(
          `❌ Error closing MongoDB connection: ${error.message}`.bgRed.white
        );
        process.exit(1);
      }
    });

    return connect;
  } catch (error) {
    console.error(
      `❌ Database connection failed: ${error.message}`.bgRed.white
    );
    console.error(`Stack: ${error.stack}`);

    // Don't exit the process immediately, let the server handle the error
    setTimeout(() => {
      console.error(
        "🔥 Exiting due to database connection failure...".bgRed.white
      );
      process.exit(1);
    }, 5000);

    throw error;
  }
};

module.exports = connectDatabase;
