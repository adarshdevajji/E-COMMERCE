const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

// Schema for individual rental items
const rentalItemSchema = new mongoose.Schema({
  rental_item_id: {
    type: String,
    required: true,
    default: () => uuidv4(),
  },
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  quantity: { type: Number, required: true, min: 1 },
  size: { type: String, default: "" }, // Optional size variant
  color: { type: String, default: "" }, // Optional color variant
  rental_price: { type: Number, required: true }, // Per day or total for this item
  security_deposit: { type: Number, required: true, min: 0 }, // Security deposit for this item
  return_status: {
    type: String,
    enum: ["NOT_RETURNED", "RETURNED", "DAMAGED", "LOST"],
    default: "NOT_RETURNED",
  },
  return_date: { type: Date }, // When this item was returned
  return_quantity: { type: Number, default: 0 }, // How many units were returned
  damage_assessment: {
    assessed: { type: Boolean, default: false },
    assessed_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assessed_date: { type: Date },
    damage_amount: { type: Number, default: 0 }, // Amount deducted from security deposit
    notes: { type: String },
  },
}, { _id: false }); // Don't create _id for subdocuments

const rentalSchema = new mongoose.Schema({
  // Basic rental info
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  rental_items: {
    type: [rentalItemSchema],
    required: true,
    validate: {
      validator: function(items) {
        return items && items.length > 0;
      },
      message: "At least one rental item is required",
    },
  },
  rental_start_date: { type: Date, required: true },
  rental_end_date: { type: Date, required: true },
  rental_status: {
    type: String,
    enum: [
      "PENDING_PAYMENT",
      "ACTIVE",
      "PARTIALLY_RETURNED",
      "COMPLETED",
      "CANCELLED",
      "PAYMENT_FAILED",
    ],
    default: "PENDING_PAYMENT",
  },

  // Shipping address reference
  shipping_address_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "UserAddress",
  },

  // Pricing
  rental_days: { type: Number, required: true }, // Calculated from dates
  total_rental_amount: { type: Number, required: true }, // Sum of all rental items' rental amounts
  total_security_deposit: { type: Number, required: true, min: 0 }, // Sum of all security deposits
  total_amount: { type: Number, required: true }, // total_rental_amount + total_security_deposit

  // Payment fields
  payment_status: {
    type: String,
    enum: ["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"],
    default: "PENDING",
  },
  payment_method: { type: String }, // "credit_card", "debit_card", "paypal", "wallet", etc.
  payment_transaction_id: { type: String }, // Payment gateway transaction ID
  payment_date: { type: Date }, // When payment was completed
  payment_amount: { type: Number }, // Actual amount paid (may differ if partial payment)

  // Security deposit refund fields
  security_deposit_refund_status: {
    type: String,
    enum: ["NONE", "PENDING", "PROCESSED", "PARTIALLY_PROCESSED", "FAILED"],
    default: "NONE",
  },
  security_deposit_refund_amount: { type: Number, default: 0 }, // Total refunded amount
  security_deposit_refund_transaction_id: { type: String },
  security_deposit_refund_date: { type: Date },
  security_deposit_deduction_amount: { type: Number, default: 0 }, // Total deducted for damages

  // Legacy refund fields (for rental amount refunds, if needed)
  refund_status: {
    type: String,
    enum: ["NONE", "PENDING", "PROCESSED", "FAILED"],
    default: "NONE",
  },
  refund_amount: { type: Number, default: 0 },
  refund_transaction_id: { type: String },
  refund_date: { type: Date },
  refund_reason: { type: String },

  // Timestamps
  created_date: { type: Date, default: Date.now },
  updated_date: { type: Date, default: Date.now },
  payment_confirmed_date: { type: Date }, // When payment was confirmed
  rental_activated_date: { type: Date }, // When rental actually started (after payment)
});

// Indexes for common queries
rentalSchema.index({ created_by: 1, rental_status: 1 }); // User's rentals
rentalSchema.index({ "rental_items.product_id": 1, rental_status: 1 }); // Product's active rentals
rentalSchema.index({ payment_status: 1 }); // Payment queries
rentalSchema.index({ rental_start_date: 1, rental_end_date: 1 }); // Date range queries
rentalSchema.index({ "rental_items.rental_item_id": 1 }); // For quick item lookups

module.exports = mongoose.model("Rental", rentalSchema);
