// server/controllers/paymentController.js
const {
  Contract,
  Payment,
  Payout,
  StudentProfile,
  Notification,
  Gig,
  Review,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const {
  getCommissionRate,
  calculateBreakdown,
  getPaymentProviderName,
  getPaymentProvider,
  mockProvider,
  razorpayProvider,
  generateInvoiceNumber,
} = require("../services/paymentService");

async function settleConfirmedPayment(payment, { transactionRef, razorpaySignature, source }) {
  if (payment.paymentStatus === "paid") {
    const existingPayout = await Payout.findOne({ payment: payment._id });
    return { payment, payout: existingPayout, alreadyPaid: true };
  }

  const isMock = payment.paymentProvider === "mock";

  payment.paymentStatus = "paid";
  payment.razorpayPaymentId = transactionRef;
  if (razorpaySignature) payment.razorpaySignature = razorpaySignature;
  payment.transactionId = transactionRef;
  payment.invoiceNumber = payment.invoiceNumber || generateInvoiceNumber();
  payment.paidAt = new Date();
  payment.failureReason = "";
  payment.auditLogs.push({
    event: `payment_confirmed_${source}`,
    status: "paid",
    details: `${isMock ? "[TEST/SIMULATED] " : ""}Payment ${transactionRef} confirmed via ${source}.`,
  });
  await payment.save();

  await Contract.findByIdAndUpdate(payment.contract, {
    $set: { paymentStatus: "paid" },
    $push: {
      activityLog: {
        action: "payment_completed",
        actor: payment.client,
        actorRole: "client",
        message: `${isMock ? "[TEST PAYMENT] " : ""}Client paid ₹${payment.amount} (Invoice: ${payment.invoiceNumber}).`,
      },
    },
  });

  let payout = await Payout.findOne({ contract: payment.contract });
  if (!payout) {
    payout = await Payout.create({
      student: payment.student,
      contract: payment.contract,
      payment: payment._id,
      grossAmount: payment.amount,
      platformCommission: payment.platformCommission,
      netAmount: payment.studentPayout,
      status: "pending",
      isSimulated: true,
      notes: isMock
        ? "TEST/SIMULATED payout queued after mock payment."
        : "Simulated academic payout pending admin settlement.",
      auditTrail: [
        {
          status: "pending",
          note: `Payout created after ${isMock ? "TEST" : "verified"} payment ${transactionRef}.`,
        },
      ],
    });

    await StudentProfile.findOneAndUpdate(
      { user: payment.student },
      { $inc: { totalEarnings: payment.studentPayout } }
    );
  }

  await Promise.all([
    Notification.create({
      user: payment.client,
      title: isMock ? "Test Payment Confirmed" : "Payment Confirmed",
      message: `${isMock ? "[TEST MODE] " : ""}Your payment of ₹${payment.amount} (${payment.invoiceNumber}) was confirmed.`,
      type: "payment",
      actionUrl: "/client/payments",
    }),
    Notification.create({
      user: payment.student,
      title: isMock ? "Test Payment Received — Payout Queued" : "Payment Received — Payout Queued",
      message: `${isMock ? "[SIMULATED] " : ""}Client paid ₹${payment.amount}. Your net earnings of ₹${payment.studentPayout} are queued for payout.`,
      type: "payment",
      actionUrl: "/student/earnings",
    }),
  ]);

  return { payment, payout, alreadyPaid: false };
}

// @desc    Client: Create a payment order (Mock or Razorpay based on PAYMENT_PROVIDER)
// @route   POST /api/payments/create-order
// @access  Private (Client owner)
const createOrder = asyncHandler(async (req, res) => {
  const { contractId } = req.body;

  const contract = await Contract.findById(contractId).populate("gig", "title");
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }
  if (contract.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to pay for this contract.", 403);
  }
  if (["cancelled", "disputed"].includes(contract.status)) {
    throw new AppError(`Cannot pay for a ${contract.status} contract.`, 400);
  }
  if (contract.paymentStatus === "paid") {
    throw new AppError("This contract has already been paid.", 409);
  }

  // Strictly resolve provider (throws 503 if razorpay selected without valid keys)
  const provider = getPaymentProvider();
  const breakdown = calculateBreakdown(contract.agreedPrice);

  const order = await provider.createOrder({
    amountInINR: breakdown.grossAmount,
    receipt: contract.contractCode || `rcpt_${contract._id.toString().slice(-8)}`,
    notes: {
      contractId: contract._id.toString(),
      clientId: contract.client.toString(),
      studentId: contract.student.toString(),
    },
  });

  const payment = await Payment.create({
    contract: contract._id,
    client: contract.client,
    student: contract.student,
    amount: breakdown.grossAmount,
    commissionRate: breakdown.commissionRate,
    platformCommission: breakdown.platformCommission,
    studentPayout: breakdown.studentPayout,
    currency: "INR",
    paymentProvider: provider.name,
    isSimulated: provider.isSimulated,
    paymentStatus: "initiated",
    payoutStatus: "pending",
    razorpayOrderId: order.id,
    auditLogs: [
      {
        event: "order_created",
        status: "initiated",
        details: `[${provider.name.toUpperCase()}] Order ${order.id} created for ₹${breakdown.grossAmount}.`,
      },
    ],
  });

  await Contract.findByIdAndUpdate(contract._id, {
    $set: { paymentStatus: "pending" },
  });

  return sendCreated(
    res,
    {
      provider: provider.name,
      isSimulated: provider.isSimulated,
      orderId: order.id,
      amount: breakdown.grossAmount,
      amountInPaise: order.amount,
      currency: "INR",
      ...(provider.name === "razorpay" && { keyId: process.env.RAZORPAY_KEY_ID }),
      contract: {
        _id: contract._id,
        contractCode: contract.contractCode,
        title: contract.gig?.title || "CampusGig Contract",
      },
      breakdown,
      paymentId: payment._id,
    },
    provider.isSimulated
      ? "Test payment order initialized (Mock Mode)"
      : "Razorpay order created successfully"
  );
});

// @desc    Client: Complete or fail a Mock Payment (only when PAYMENT_PROVIDER=mock)
// @route   POST /api/payments/mock/complete
// @access  Private (Client owner)
const completeMockPayment = asyncHandler(async (req, res) => {
  if (getPaymentProviderName() !== "mock") {
    throw new AppError("Mock payment endpoint is disabled when PAYMENT_PROVIDER is not 'mock'.", 400);
  }

  const { paymentId, outcome, reason } = req.body;
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError("Payment record not found.", 404);
  }
  if (payment.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to confirm this payment.", 403);
  }
  if (payment.paymentProvider !== "mock") {
    throw new AppError("This payment was not initiated with the mock provider.", 400);
  }
  if (payment.paymentStatus === "paid") {
    throw new AppError("Duplicate payment blocked: this payment has already been completed.", 409);
  }
  if (!["initiated", "pending"].includes(payment.paymentStatus)) {
    throw new AppError(`Cannot process payment from '${payment.paymentStatus}' state. Start a new order.`, 400);
  }

  if (outcome === "failed") {
    payment.paymentStatus = "failed";
    payment.failureReason = reason?.trim() || "Simulated payment failure (Test Mode).";
    payment.auditLogs.push({
      event: "mock_payment_failed",
      status: "failed",
      details: `[TEST/SIMULATED] ${payment.failureReason}`,
    });
    await payment.save();

    await Contract.findByIdAndUpdate(payment.contract, {
      $set: { paymentStatus: "unpaid" },
    });

    return sendSuccess(res, { payment }, "Simulated payment failure recorded (TEST MODE).");
  }

  const txnId = mockProvider.generateMockTransactionId();
  const result = await settleConfirmedPayment(payment, {
    transactionRef: txnId,
    source: "mock_provider",
  });

  return sendSuccess(res, result, "Test payment completed successfully (SIMULATED).");
});

// @desc    Client: Verify Razorpay payment signature & confirm payment
// @route   POST /api/payments/verify
// @access  Private (Client owner)
const verifyPayment = asyncHandler(async (req, res) => {
  if (getPaymentProviderName() !== "razorpay") {
    throw new AppError("Razorpay verification is only active when PAYMENT_PROVIDER=razorpay.", 400);
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) {
    throw new AppError("Payment order not found.", 404);
  }
  if (payment.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to verify this payment.", 403);
  }
  if (payment.paymentStatus === "paid") {
    const existingPayout = await Payout.findOne({ payment: payment._id });
    return sendSuccess(
      res,
      { payment, payout: existingPayout, alreadyPaid: true },
      "Payment already verified"
    );
  }

  const isValid = razorpayProvider.verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    payment.paymentStatus = "failed";
    payment.failureReason = "Invalid Razorpay payment signature.";
    payment.auditLogs.push({
      event: "signature_verification_failed",
      status: "failed",
      details: `Invalid signature for payment ${razorpay_payment_id}.`,
    });
    await payment.save();
    throw new AppError("Payment signature verification failed.", 400);
  }

  const result = await settleConfirmedPayment(payment, {
    transactionRef: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
    source: "razorpay_verify",
  });

  return sendSuccess(res, result, "Payment verified and confirmed!");
});

// @desc    Client: Record failed Razorpay Checkout attempt
// @route   POST /api/payments/:id/mark-failed
// @access  Private (Client owner)
const markPaymentFailed = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    throw new AppError("Payment not found", 404);
  }
  if (payment.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized.", 403);
  }
  if (payment.paymentStatus === "paid") {
    throw new AppError("Cannot mark a paid transaction as failed.", 400);
  }

  payment.paymentStatus = "failed";
  payment.failureReason = req.body.reason || "Payment cancelled or failed at gateway.";
  payment.auditLogs.push({
    event: "checkout_failed",
    status: "failed",
    details: payment.failureReason,
  });
  await payment.save();

  await Contract.findByIdAndUpdate(payment.contract, {
    $set: { paymentStatus: "unpaid" },
  });

  return sendSuccess(res, payment, "Payment failure recorded.");
});

// @desc    Razorpay Webhook Handler
// @route   POST /api/payments/webhook
// @access  Public (Razorpay signed webhook)
const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];
  const rawBody = req.rawBody || JSON.stringify(req.body);

  if (!signature || !razorpayProvider.verifyWebhookSignature(rawBody, signature)) {
    throw new AppError("Invalid Razorpay webhook signature.", 400);
  }

  const event = req.body.event;
  const paymentEntity = req.body.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  const paymentId = paymentEntity?.id;
  const eventKey = `${event}:${paymentId || orderId}`;

  if (!orderId) {
    return sendSuccess(res, { ignored: true }, "Webhook acknowledged (no order_id)");
  }

  const payment = await Payment.findOne({ razorpayOrderId: orderId });
  if (!payment) {
    return sendSuccess(res, { ignored: true }, "Order not tracked");
  }

  if (payment.processedWebhookEvents?.includes(eventKey)) {
    return sendSuccess(
      res,
      { duplicate: true, event: eventKey },
      "Duplicate webhook event ignored"
    );
  }

  payment.processedWebhookEvents.push(eventKey);

  if (event === "payment.captured" || event === "order.paid") {
    if (paymentEntity.amount && Math.round(paymentEntity.amount / 100) !== payment.amount) {
      payment.auditLogs.push({
        event: "webhook_amount_mismatch",
        status: "flagged",
        details: `Expected ₹${payment.amount}, webhook reported ₹${paymentEntity.amount / 100}.`,
      });
      await payment.save();
      throw new AppError("Payment amount mismatch detected.", 400);
    }

    await settleConfirmedPayment(payment, {
      transactionRef: paymentId,
      source: "webhook",
    });
    return sendSuccess(res, { processed: true, event }, "Webhook payment captured");
  }

  if (event === "payment.failed") {
    if (payment.paymentStatus !== "paid") {
      payment.paymentStatus = "failed";
      payment.failureReason = paymentEntity?.error_description || "Payment failed at gateway.";
      payment.auditLogs.push({
        event: "webhook_payment_failed",
        status: "failed",
        details: payment.failureReason,
      });
      await payment.save();
    }
    return sendSuccess(res, { processed: true, event }, "Webhook failure recorded");
  }

  await payment.save();
  return sendSuccess(res, { processed: true, event }, "Webhook event logged");
});

// @desc    Client: View payment history & summary
// @route   GET /api/payments/client
// @access  Private (Client)
const getClientPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ client: req.user._id })
    .populate({
      path: "contract",
      select: "contractCode agreedPrice status gig",
      populate: { path: "gig", select: "title category" },
    })
    .populate("student", "name email")
    .sort({ createdAt: -1 });

  const totalPaid = payments
    .filter((p) => p.paymentStatus === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  return sendSuccess(
    res,
    {
      payments,
      totalPaid,
      commissionRate: getCommissionRate(),
      activeProvider: getPaymentProviderName(),
    },
    "Client payments fetched"
  );
});

// @desc    Client: Spending & Project Analytics Dashboard
// @route   GET /api/payments/client/analytics
// @access  Private (Client)
const getClientAnalytics = asyncHandler(async (req, res) => {
  const [gigs, contracts, payments, reviewsCount] = await Promise.all([
    Gig.find({ client: req.user._id }).select("status"),
    Contract.find({ client: req.user._id })
      .populate("gig", "title category")
      .populate("student", "name avatar"),
    Payment.find({ client: req.user._id })
      .populate({
        path: "contract",
        select: "contractCode agreedPrice status gig",
        populate: { path: "gig", select: "title category" },
      })
      .populate("student", "name avatar")
      .sort({ createdAt: -1 }),
    Review.countDocuments({ reviewer: req.user._id }),
  ]);

  const activeStatuses = ["active", "in_progress", "submitted", "revision_requested"];
  const activeProjects = contracts.filter((c) => activeStatuses.includes(c.status)).length;
  const completedProjects = contracts.filter((c) => c.status === "completed").length;

  const paidPayments = payments.filter((p) => p.paymentStatus === "paid");
  const totalAmountSpent = paidPayments.reduce((sum, p) => sum + p.amount, 0);

  const unpaidContracts = contracts.filter(
    (c) => c.paymentStatus !== "paid" && !["cancelled", "disputed"].includes(c.status)
  );
  const pendingPayments = unpaidContracts.reduce((sum, c) => sum + Number(c.agreedPrice || 0), 0);

  const monthMap = new Map();
  for (const p of paidPayments) {
    const dt = new Date(p.paidAt || p.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const prev = monthMap.get(key) || { month: label, spent: 0, count: 0 };
    prev.spent += p.amount;
    prev.count += 1;
    monthMap.set(key, prev);
  }
  const monthlySpending = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  return sendSuccess(
    res,
    {
      activeProvider: getPaymentProviderName(),
      summary: {
        totalProjectsPosted: gigs.length,
        activeProjects,
        completedProjects,
        totalAmountSpent,
        pendingPayments,
        pendingPaymentsCount: unpaidContracts.length,
        reviewsCount,
      },
      monthlySpending,
      payments,
    },
    "Client analytics fetched"
  );
});

// @desc    Get invoice/receipt details for an authorized payment
// @route   GET /api/payments/:id/invoice
// @access  Private (Client, Student, or Admin)
const getPaymentInvoice = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate({
      path: "contract",
      select: "contractCode agreedPrice deadline completedAt gig",
      populate: { path: "gig", select: "title category" },
    })
    .populate("client", "name email")
    .populate("student", "name email");

  if (!payment) {
    throw new AppError("Payment record not found", 404);
  }

  const isAllowed =
    payment.client._id.toString() === req.user._id.toString() ||
    payment.student._id.toString() === req.user._id.toString() ||
    req.user.role === "admin";
  if (!isAllowed) {
    throw new AppError("Not authorized to access this invoice.", 403);
  }

  return sendSuccess(res, payment, "Invoice fetched successfully");
});

// @desc    Student: Earnings dashboard, monthly chart & simulated payout history
// @route   GET /api/payments/student/earnings
// @access  Private (Student)
const getStudentEarnings = asyncHandler(async (req, res) => {
  const yearFilter = req.query.year ? Number(req.query.year) : null;

  const [payments, payouts, unpaidContracts] = await Promise.all([
    Payment.find({ student: req.user._id, paymentStatus: "paid" })
      .populate({
        path: "contract",
        select: "contractCode status agreedPrice gig",
        populate: { path: "gig", select: "title category" },
      })
      .populate("client", "name")
      .sort({ paidAt: -1, createdAt: -1 }),
    Payout.find({ student: req.user._id })
      .populate({
        path: "contract",
        select: "contractCode gig",
        populate: { path: "gig", select: "title" },
      })
      .sort({ createdAt: -1 }),
    Contract.find({
      student: req.user._id,
      status: { $in: ["active", "in_progress", "submitted", "revision_requested", "completed"] },
      paymentStatus: { $ne: "paid" },
    }).select("agreedPrice status contractCode"),
  ]);

  const availableYearsSet = new Set();
  for (const p of payments) {
    const dt = new Date(p.paidAt || p.createdAt);
    availableYearsSet.add(dt.getFullYear());
  }
  const availableYears = Array.from(availableYearsSet).sort((a, b) => b - a);

  const filteredPayments = yearFilter
    ? payments.filter((p) => new Date(p.paidAt || p.createdAt).getFullYear() === yearFilter)
    : payments;

  const grossEarnings = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalCommission = filteredPayments.reduce((sum, p) => sum + p.platformCommission, 0);
  const totalNetEarnings = filteredPayments.reduce((sum, p) => sum + p.studentPayout, 0);
  const completedProjectEarnings = filteredPayments
    .filter((p) => p.contract?.status === "completed")
    .reduce((sum, p) => sum + p.studentPayout, 0);

  const pendingContractPayments = unpaidContracts.reduce(
    (sum, c) => sum + Number(c.agreedPrice || 0),
    0
  );

  const paidOut = payouts
    .filter((po) => po.status === "paid")
    .reduce((sum, po) => sum + po.netAmount, 0);
  const pendingPayouts = payouts
    .filter((po) => ["pending", "processing"].includes(po.status))
    .reduce((sum, po) => sum + po.netAmount, 0);

  const monthMap = new Map();
  const yearMap = new Map();
  for (const p of filteredPayments) {
    const dt = new Date(p.paidAt || p.createdAt);
    const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const mLabel = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const mPrev = monthMap.get(mKey) || { month: mLabel, gross: 0, commission: 0, earnings: 0, count: 0 };
    mPrev.gross += p.amount;
    mPrev.commission += p.platformCommission;
    mPrev.earnings += p.studentPayout;
    mPrev.count += 1;
    monthMap.set(mKey, mPrev);
  }

  for (const p of payments) {
    const yr = String(new Date(p.paidAt || p.createdAt).getFullYear());
    const yPrev = yearMap.get(yr) || { year: yr, gross: 0, commission: 0, earnings: 0, count: 0 };
    yPrev.gross += p.amount;
    yPrev.commission += p.platformCommission;
    yPrev.earnings += p.studentPayout;
    yPrev.count += 1;
    yearMap.set(yr, yPrev);
  }

  const monthlyEarnings = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);
  const yearlyEarnings = Array.from(yearMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  const payoutByContract = new Map(
    payouts.map((po) => [String(po.contract?._id || po.contract), po])
  );
  const projectBreakdown = filteredPayments.map((p) => {
    const cId = String(p.contract?._id || p.contract);
    const po = payoutByContract.get(cId);
    return {
      paymentId: p._id,
      contractId: cId,
      contractCode: p.contract?.contractCode || "",
      projectTitle: p.contract?.gig?.title || "Contract",
      category: p.contract?.gig?.category || "",
      clientName: p.client?.name || "Client",
      grossAmount: p.amount,
      commissionRate: p.commissionRate,
      platformCommission: p.platformCommission,
      netEarnings: p.studentPayout,
      paymentStatus: p.paymentStatus,
      payoutStatus: po?.status || p.payoutStatus || "pending",
      isSimulated: p.isSimulated,
      paidAt: p.paidAt || p.createdAt,
    };
  });

  return sendSuccess(
    res,
    {
      activeProvider: getPaymentProviderName(),
      availableYears,
      summary: {
        grossEarnings,
        totalCommission,
        totalEarnings: totalNetEarnings,
        completedProjectEarnings,
        pendingPayments: pendingContractPayments,
        pendingEarnings: pendingPayouts,
        availablePayoutBalance: pendingPayouts,
        paidOutBalance: paidOut,
        commissionRate: getCommissionRate(),
      },
      monthlyEarnings,
      yearlyEarnings,
      projectBreakdown,
      payments: filteredPayments,
      payouts,
    },
    "Student earnings fetched"
  );
});

// @desc    Admin: Payment & Simulated Payout monitoring
// @route   GET /api/payments/admin/overview
// @access  Private (Admin)
const adminGetPaymentOverview = asyncHandler(async (req, res) => {
  const paymentFilter = {};
  if (req.query.paymentStatus && req.query.paymentStatus !== "all") {
    paymentFilter.paymentStatus = req.query.paymentStatus;
  }

  const [payments, payouts] = await Promise.all([
    Payment.find(paymentFilter)
      .populate("contract", "contractCode")
      .populate("client", "name email")
      .populate("student", "name email")
      .sort({ createdAt: -1 })
      .limit(100),
    Payout.find()
      .populate("contract", "contractCode")
      .populate("student", "name email")
      .sort({ createdAt: -1 })
      .limit(100),
  ]);

  const paidPayments = payments.filter((p) => p.paymentStatus === "paid");
  const totalVolume = paidPayments.reduce((s, p) => s + p.amount, 0);
  const platformRevenue = paidPayments.reduce((s, p) => s + p.platformCommission, 0);

  return sendSuccess(
    res,
    {
      activeProvider: getPaymentProviderName(),
      metrics: {
        totalVolume,
        platformRevenue,
        paidCount: paidPayments.length,
        failedCount: payments.filter((p) => p.paymentStatus === "failed").length,
        pendingPayoutsCount: payouts.filter((po) => po.status === "pending").length,
      },
      payments,
      payouts,
    },
    "Admin payment overview fetched"
  );
});

// @desc    Admin: Update simulated payout status
// @route   PATCH /api/payments/admin/payouts/:payoutId
// @access  Private (Admin)
const adminUpdatePayoutStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;

  const payout = await Payout.findById(req.params.payoutId);
  if (!payout) {
    throw new AppError("Payout record not found", 404);
  }
  if (payout.status === "paid" && status !== "paid") {
    throw new AppError("Cannot revert a payout that is already marked Paid.", 400);
  }

  payout.status = status;
  payout.processedBy = req.user._id;
  if (notes?.trim()) payout.notes = notes.trim();
  if (status === "paid") {
    payout.paidAt = new Date();
    payout.payoutReference =
      payout.payoutReference ||
      `SIM-PAYOUT-${Date.now().toString(36).toUpperCase()}`;
  }
  payout.auditTrail.push({
    status,
    note: notes?.trim() || `Admin updated simulated payout to ${status}.`,
    actor: req.user._id,
  });
  await payout.save();

  const mappedPaymentPayoutStatus = status === "paid" ? "settled" : status;
  await Payment.findByIdAndUpdate(payout.payment, {
    $set: { payoutStatus: mappedPaymentPayoutStatus },
  });

  await Notification.create({
    user: payout.student,
    title: `Simulated Payout ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message:
      status === "paid"
        ? `Your simulated payout of ₹${payout.netAmount} (${payout.payoutReference}) is marked Paid.`
        : `Your payout of ₹${payout.netAmount} status changed to ${status}.`,
    type: "payment",
    actionUrl: "/student/earnings",
  });

  return sendSuccess(res, payout, `Simulated payout marked as ${status}.`);
});

module.exports = {
  createOrder,
  completeMockPayment,
  verifyPayment,
  markPaymentFailed,
  handleWebhook,
  getClientPayments,
  getClientAnalytics,
  getPaymentInvoice,
  getStudentEarnings,
  adminGetPaymentOverview,
  adminUpdatePayoutStatus,
};
