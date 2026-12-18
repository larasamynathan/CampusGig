// server/controllers/healthController.js
const { getHealthReport } = require("../services/healthService");
const { sendSuccess } = require("../utils/apiResponse");

const checkHealth = (_req, res) => {
  const report = getHealthReport();
  return sendSuccess(res, report, "CampusGig API is healthy");
};

module.exports = { checkHealth };
