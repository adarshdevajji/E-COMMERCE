const mongoose = require("mongoose");
const crypto = require("crypto");

const orderSchema = new mongoose.Schema({
  order_id: { type: String, unique: true }, // Not required - auto-generated in pre-save hook
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  order_type: {
    type: String,
    enum: ["PURCHASE", "RENTAL"],
    required: true,
    default: "PURCHASE",
  },
  order_status: {
    type: String,
    enum: [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "REFUNDED",
    ],
    default: "PENDING",
  },

  // Order items (for purchase orders)
  order_items: [
    {
      product_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },
      product_name: { type: String, required: true }, // Snapshot
      quantity: { type: Number, required: true, min: 1 },
      price: { type: Number, required: true }, // Snapshot at time of order
      size: { type: String, default: "" },
      color: { type: String, default: "" },
      subtotal: { type: Number, required: true }, // quantity * price
    },
  ],

  // Rental reference (for rental orders)
  rental_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Rental",
  },

  // Shipping address reference
  shipping_address_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "UserAddress",
    required: true,
  },

  // Pricing
  subtotal: { type: Number, required: true, default: 0 },
  tax: { type: Number, default: 0 }, // Fixed rate: 0 (no tax)
  shipping_charges: { type: Number, required: true, default: 0 },
  discount: { type: Number, default: 0 },
  total_amount: { type: Number, required: true },

  // Payment
  payment_status: {
    type: String,
    enum: ["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"],
    default: "PENDING",
  },
  payment_method: { type: String }, // "credit_card", "debit_card", "razorpay", "wallet", etc.
  payment_transaction_id: { type: String }, // Payment gateway transaction ID
  payment_date: { type: Date },
  payment_amount: { type: Number }, // Actual amount paid

  // Tracking
  tracking_number: { type: String },
  shipping_provider: { type: String },

  // Timestamps
  created_date: { type: Date, default: Date.now },
  updated_date: { type: Date, default: Date.now },
  shipped_date: { type: Date },
  delivered_date: { type: Date },
  cancelled_date: { type: Date },
  cancellation_reason: { type: String },
});

// Indexes for common queries
orderSchema.index({ user_id: 1, order_status: 1 });
orderSchema.index({ order_id: 1 });
orderSchema.index({ payment_status: 1 });
orderSchema.index({ created_date: -1 });

// Pre-save hook to generate order_id if not provided
// This runs before validation, so order_id is always set
orderSchema.pre("save", async function (next) {
  // Always generate order_id if not already set
  if (!this.order_id) {
    let order_id;
    let isUnique = false;
    let attempts = 0;
    const maxAttempts = 10;

    while (!isUnique && attempts < maxAttempts) {
      // Generate order_id: ORD + timestamp + random string
      const timestamp = Date.now().toString(36).toUpperCase();
      const randomStr = crypto.randomBytes(4).toString("hex").toUpperCase();
      order_id = `ORD${timestamp}${randomStr}`;

      // Check if order_id already exists using this.constructor to avoid circular dependency
      const existingOrder = await this.constructor.findOne({ order_id });
      if (!existingOrder) {
        isUnique = true;
      } else {
        attempts++;
      }
    }

    if (!isUnique) {
      return next(
        new Error("Failed to generate unique order ID after multiple attempts")
      );
    }

    this.order_id = order_id;
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
