const express = require("express");
const router = express.Router();
const paymentService = require("../services/paymentService");
const orderService = require("../services/orderService");
const rentalService = require("../services/rentalService");
const auth = require("../middlewares/auth");
const logger = require("../logger");

// Create payment order for checkout - requires authentication
router.post("/create-order", auth, async (req, res, next) => {
  logger.info(
    `PaymentRoute: POST /create-order - Request received to create payment order by user: ${
      req.user._id || req.user.id
    }`
  );
  try {
    const { type, id, amount } = req.body;

    if (!type || !id || !amount) {
      logger.warn("PaymentRoute: POST /create-order - Missing required fields");
      return res.status(400).json({
        error: "type, id, and amount are required",
      });
    }

    if (type !== "order" && type !== "rental") {
      logger.warn(`PaymentRoute: POST /create-order - Invalid type: ${type}`);
      return res.status(400).json({
        error: "type must be 'order' or 'rental'",
      });
    }

    const paymentOrder = await paymentService.createPaymentOrder(
      type,
      id,
      amount
    );

    logger.info(
      `PaymentRoute: POST /create-order - Successfully created payment order`
    );
    res.json(paymentOrder);
  } catch (err) {
    logger.error(`PaymentRoute: POST /create-order - Error: ${err.message}`, {
      error: err.message,
      stack: err.stack,
      name: err.name,
    });

    // Return specific error messages
    if (
      err.name === "RazorpayConfigError" ||
      err.message.includes("Razorpay credentials")
    ) {
      return res.status(500).json({
        error: "Payment gateway not configured. Please contact support.",
      });
    }

    if (err.message.includes("Failed to create Razorpay order")) {
      return res.status(500).json({
        error: "Failed to create payment order. Please try again.",
      });
    }

    next(err);
  }
});

// Verify and process payment for order - requires authentication
router.post("/verify/order/:orderId", auth, async (req, res, next) => {
  logger.info(
    `PaymentRoute: POST /verify/order/:orderId - Request received to verify payment for order: ${
      req.params.orderId
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const order = await paymentService.processOrderPayment(
      req.params.orderId,
      req.body
    );

    logger.info(
      `PaymentRoute: POST /verify/order/:orderId - Successfully verified and processed payment for order: ${req.params.orderId}`
    );
    res.json(order);
  } catch (err) {
    logger.error(
      `PaymentRoute: POST /verify/order/:orderId - Error: ${err.message}`,
      err
    );
    next(err);
  }
});

// Verify and process payment for rental - requires authentication
router.post("/verify/rental/:rentalId", auth, async (req, res, next) => {
  logger.info(
    `PaymentRoute: POST /verify/rental/:rentalId - Request received to verify payment for rental: ${
      req.params.rentalId
    } by user: ${req.user._id || req.user.id}`
  );
  try {
    const rental = await paymentService.processRentalPayment(
      req.params.rentalId,
      req.body
    );

    logger.info(
      `PaymentRoute: POST /verify/rental/:rentalId - Successfully verified and processed payment for rental: ${req.params.rentalId}`
    );
    res.json(rental);
  } catch (err) {
    logger.error(
      `PaymentRoute: POST /verify/rental/:rentalId - Error: ${err.message}`,
      { error: err.message, stack: err.stack, name: err.name }
    );

    // Return specific error messages
    if (err.message === "Invalid payment signature") {
      return res.status(400).json({
        error: "Invalid payment signature. Payment verification failed.",
      });
    }

    if (err.message === "Rental not found") {
      return res.status(404).json({
        error: "Rental not found",
      });
    }

    next(err);
  }
});

// Razorpay webhook handler (for payment status updates)
router.post("/webhook", async (req, res, next) => {
  logger.info("PaymentRoute: POST /webhook - Razorpay webhook received");
  try {
    // Verify webhook signature
    const crypto = require("crypto");
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];

    if (webhookSecret && signature) {
      const generatedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(JSON.stringify(req.body))
        .digest("hex");

      if (generatedSignature !== signature) {
        logger.warn("PaymentRoute: POST /webhook - Invalid webhook signature");
        return res.status(400).json({ error: "Invalid signature" });
      }
    }

    const event = req.body.event;
    const payload = req.body.payload;

    logger.info(
      `PaymentRoute: POST /webhook - Processing webhook event: ${event}`
    );

    // Handle different webhook events
    if (event === "payment.captured") {
      // Payment was successfully captured
      const paymentId = payload.payment.entity.id;
      logger.info(
        `PaymentRoute: POST /webhook - Payment captured: ${paymentId}`
      );
      // You can update order/rental status here if needed
    } else if (event === "payment.failed") {
      // Payment failed
      const paymentId = payload.payment.entity.id;
      logger.warn(`PaymentRoute: POST /webhook - Payment failed: ${paymentId}`);
      // You can update order/rental status here if needed
    }

    res.json({ status: "success" });
  } catch (err) {
    logger.error(`PaymentRoute: POST /webhook - Error: ${err.message}`, err);
    next(err);
  }
});

module.exports = router;
