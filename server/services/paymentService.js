// server/services/paymentService.js
const { AppError } = require("../middleware/errorHandler");
const mockProvider = require("./providers/MockPaymentProvider");
const razorpayProvider = require("./providers/RazorpayPaymentProvider");

function getCommissionRate() {
  const raw = Number(process.env.PLATFORM_COMMISSION_PERCENT);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 30) {
    return raw;
  }
  return 10;
}

function calculateBreakdown(grossAmount, rate = getCommissionRate()) {
  const gross = Math.round(Number(grossAmount));
  const platformCommission = Math.round((gross * rate) / 100);
  const studentPayout = Math.max(0, gross - platformCommission);
  return {
    grossAmount: gross,
    commissionRate: rate,
    platformCommission,
    studentPayout,
  };
}

function getPaymentProviderName() {
  const configured = (process.env.PAYMENT_PROVIDER || "mock").toLowerCase().trim();
  if (configured !== "mock" && configured !== "razorpay") {
    throw new AppError(
      `Unsupported PAYMENT_PROVIDER "${configured}". Must be "mock" or "razorpay".`,
      500
    );
  }
  return configured;
}

// Never silently falls back to mock if razorpay is selected without credentials
function getPaymentProvider({ requireWebhook = false } = {}) {
  const name = getPaymentProviderName();
  if (name === "razorpay") {
    razorpayProvider.validateCredentials({ requireWebhook });
    return razorpayProvider;
  }
  return mockProvider;
}

function generateInvoiceNumber() {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `INV-${new Date().getFullYear()}-${rand}`;
}

module.exports = {
  getCommissionRate,
  calculateBreakdown,
  getPaymentProviderName,
  getPaymentProvider,
  mockProvider,
  razorpayProvider,
  generateInvoiceNumber,
};
