// server/services/providers/MockPaymentProvider.js
const crypto = require("crypto");

class MockPaymentProvider {
  constructor() {
    this.name = "mock";
    this.isSimulated = true;
  }

  async createOrder({ amountInINR, receipt }) {
    const suffix = crypto.randomBytes(6).toString("hex").toUpperCase();
    return {
      id: `order_mock_${suffix}`,
      amount: Math.round(amountInINR * 100),
      currency: "INR",
      receipt,
      provider: this.name,
      isSimulated: true,
    };
  }

  generateMockTransactionId() {
    const suffix = crypto.randomBytes(6).toString("hex").toUpperCase();
    return `TEST_TXN_${suffix}`;
  }
}

module.exports = new MockPaymentProvider();
