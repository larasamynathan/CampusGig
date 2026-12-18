// server/config/db.js
const mongoose = require("mongoose");

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let connectionListenersAttached = false;

const attachConnectionListeners = () => {
  if (connectionListenersAttached) return;
  connectionListenersAttached = true;

  mongoose.connection.on("connected", () => {
    console.log(`✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on("error", (err) => {
    console.error(`❌ MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("⚠️  MongoDB disconnected.");
  });
};

const connectDB = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.warn(
      "⚠️  MONGO_URI not set in .env — running without an active MongoDB connection."
    );
    return null;
  }

  attachConnectionListeners();

  try {
    const conn = await mongoose.connect(uri, {
      dbName: process.env.MONGO_DB_NAME || "campusgig",
      serverSelectionTimeoutMS: 10000,
    });
    return conn;
  } catch (err) {
    console.error(`❌ MongoDB connection error: ${err.message}`);
    throw err;
  }
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

const getDBStatus = () => {
  const state = mongoose.connection.readyState;
  return {
    state: DB_STATES[state] || "unknown",
    connected: state === 1,
    name: state === 1 ? mongoose.connection.name : null,
    host: state === 1 ? mongoose.connection.host : null,
  };
};

module.exports = { connectDB, disconnectDB, getDBStatus };
