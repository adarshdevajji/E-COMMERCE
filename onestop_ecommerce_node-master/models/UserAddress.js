const mongoose = require("mongoose");

const userAddressSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  address_type: {
    type: String,
    enum: ["HOME", "WORK", "OTHER"],
    default: "HOME",
  },
  full_name: { type: String, required: true },
  phone: { type: String, required: true },
  address_line1: { type: String, required: true },
  address_line2: { type: String },
  city: { type: String, required: true },
  state: { type: String, required: true },
  postal_code: { type: String, required: true },
  country: { type: String, required: true, default: "India" },
  is_default: { type: Boolean, default: false },
  is_active: { type: Boolean, default: true },
  created_date: { type: Date, default: Date.now },
  updated_date: { type: Date, default: Date.now },
});

// Index for user addresses
userAddressSchema.index({ user_id: 1, is_active: 1 });

module.exports = mongoose.model("UserAddress", userAddressSchema);
