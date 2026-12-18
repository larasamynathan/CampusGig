// server/services/auditService.js
const { AdminAuditLog } = require("../models");

async function logAdminAction({
  adminId,
  actionType,
  targetEntity,
  targetId = null,
  description,
  previousValues = null,
  updatedValues = null,
}) {
  try {
    return await AdminAuditLog.create({
      admin: adminId,
      actionType,
      targetEntity,
      targetId,
      description,
      previousValues,
      updatedValues,
    });
  } catch (err) {
    console.error("Audit log error:", err.message);
    return null;
  }
}

module.exports = { logAdminAction };
