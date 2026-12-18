// server/services/providers/RazorpayPaymentProvider.js
const crypto = require("crypto");
const Razorpay = require("razorpay");
const { AppError } = require("../../middleware/errorHandler");

const PLACEHOLDER_VALUES = new Set([
  "",
  "rzp_test_xxxxxxxxxx",
  "your_razorpay_secret",
  "your_webhook_secret",
]);

function isValidConfigValue(val) {
  return Boolean(val && !PLACEHOLDER_VALUES.has(String(val).trim()));
}

function safeCompareHex(a = "", b = "") {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

class RazorpayPaymentProvider {
  constructor() {
    this.name = "razorpay";
    this.isSimulated = false;
  }

  validateCredentials({ requireWebhook = false } = {}) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!isValidConfigValue(keyId) || !isValidConfigValue(keySecret)) {
      throw new AppError(
        "Razorpay payment provider is selected, but valid RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET credentials are not configured in server/.env.",
        503
      );
    }
    if (requireWebhook && !isValidConfigValue(webhookSecret)) {
      throw new AppError(
        "RAZORPAY_WEBHOOK_SECRET is not configured in server/.env.",
        503
      );
    }
    return { keyId, keySecret, webhookSecret };
  }

  getClient() {
    const { keyId, keySecret } = this.validateCredentials();
    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  }

  async createOrder({ amountInINR, receipt, notes = {} }) {
    const client = this.getClient();
    return client.orders.create({
      amount: Math.round(amountInINR * 100),
      currency: "INR",
      receipt,
      notes,
    });
  }

  verifyPaymentSignature({ orderId, paymentId, signature }) {
    const { keySecret } = this.validateCredentials();
    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    return safeCompareHex(expected, signature);
  }

  verifyWebhookSignature(rawBody, signature) {
    const { webhookSecret } = this.validateCredentials({ requireWebhook: true });
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");
    return safeCompareHex(expected, signature);
  }
}

module.exports = new RazorpayPaymentProvider();
