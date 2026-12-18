// server/services/healthService.js
const { getDBStatus } = require("../config/db");

const getHealthReport = () => {
  const db = getDBStatus();
  return {
    service: "CampusGig API",
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    environment: process.env.NODE_ENV || "development",
    database: {
      state: db.state,
      connected: db.connected,
      name: db.name,
    },
    timestamp: new Date().toISOString(),
  };
};

module.exports = { getHealthReport };
