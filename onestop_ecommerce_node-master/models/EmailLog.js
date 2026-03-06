const mongoose = require("mongoose");

const emailLogSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  email: { type: String, required: true },
  subject: { type: String, required: true },
  template_name: { type: String }, // e.g., "email_verification", "password_reset"
  purpose: {
    type: String,
    enum: [
      "EMAIL_VERIFICATION",
      "PASSWORD_RESET",
      "ORDER_CONFIRMATION",
      "ORDER_SHIPPED",
      "ORDER_DELIVERED",
      "ORDER_CANCELLED",
      "ORDER_REFUNDED",
      "PAYMENT_FAILED",
      "RENTAL_CONFIRMATION",
      "RENTAL_RETURN_CONFIRMATION",
      "RENTAL_CANCELLED",
      "SECURITY_DEPOSIT_REFUND",
      "RENTAL_DAMAGE_ASSESSMENT",
      "WELCOME_EMAIL",
      "ACCOUNT_STATUS_CHANGE",
      "PRODUCT_APPROVED",
      "PRODUCT_REJECTED",
      "PRODUCT_OUT_OF_STOCK",
      "PRICE_CHANGE_NOTIFICATION",
      "ADMIN_NEW_ORDER",
      "ADMIN_NEW_RENTAL",
      "ADMIN_PAYMENT_FAILURE",
      "LOW_STOCK_ALERT",
      "RENTAL_VOTE_MILESTONE",
      "OTHER"
    ],
    default: "OTHER",
  },
  status: {
    type: String,
    enum: ["PENDING", "SENT", "FAILED", "BOUNCED"],
    default: "PENDING",
  },
  error_message: { type: String }, // If sending failed
  sent_at: { type: Date },
  created_date: { type: Date, default: Date.now },
  // Store email content for tracking (optional, can be large)
  email_body: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed }, // Additional data like OTP, order_id, etc.
});

// Indexes for common queries
emailLogSchema.index({ user_id: 1, created_date: -1 });
emailLogSchema.index({ email: 1, created_date: -1 });
emailLogSchema.index({ status: 1, created_date: -1 });
emailLogSchema.index({ purpose: 1, created_date: -1 });

module.exports = mongoose.model("EmailLog", emailLogSchema);

