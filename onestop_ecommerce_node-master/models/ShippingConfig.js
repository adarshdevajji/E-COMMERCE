const mongoose = require("mongoose");

const shippingConfigSchema = new mongoose.Schema({
  config_key: { type: String, required: true, unique: true },
  config_value: { type: Number, required: true }, // Shipping charges amount
  is_active: { type: Boolean, default: true },
  description: { type: String },
  created_date: { type: Date, default: Date.now },
  updated_date: { type: Date, default: Date.now },
});

module.exports = mongoose.model("ShippingConfig", shippingConfigSchema);
