const mongoose = require("mongoose");

const productRentalVoteSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  created_date: {
    type: Date,
    default: Date.now,
  },
});

// Compound unique index: one vote per user per product
productRentalVoteSchema.index(
  { user_id: 1, product_id: 1 },
  { unique: true }
);

// Index for efficient querying by product
productRentalVoteSchema.index({ product_id: 1, created_date: -1 });

// Index for efficient querying by user
productRentalVoteSchema.index({ user_id: 1, created_date: -1 });

module.exports = mongoose.model("ProductRentalVote", productRentalVoteSchema);

