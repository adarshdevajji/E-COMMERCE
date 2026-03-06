const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  email: { type: String, required: true },
  otp: { type: String, required: true }, // 6-digit OTP
  purpose: {
    type: String,
    enum: ["EMAIL_VERIFICATION", "PASSWORD_RESET", "OTHER"],
    default: "EMAIL_VERIFICATION",
  },
  expires_at: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  max_attempts: { type: Number, default: 3 },
  verified: { type: Boolean, default: false },
  verified_at: { type: Date },
  created_date: { type: Date, default: Date.now },
});

// Index for finding active OTPs
otpSchema.index({ user_id: 1, verified: 1, expires_at: 1 });
otpSchema.index({ email: 1, verified: 1, expires_at: 1 });

// Auto-delete expired OTPs after 24 hours (optional cleanup)
otpSchema.index({ expires_at: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model("OTP", otpSchema);

