const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema({
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  size: { type: String, default: "" }, // Optional size variant (default to empty string for unique index)
  color: { type: String, default: "" }, // Optional color variant (default to empty string for unique index)
  created_date: { type: Date, default: Date.now },
  updated_date: { type: Date, default: Date.now },
});

// Compound index to ensure one product per user (with same size/color combination)
// Note: We normalize null/undefined to empty string in service layer for consistency
wishlistSchema.index(
  { created_by: 1, product_id: 1, size: 1, color: 1 },
  { unique: true }
);

module.exports = mongoose.model("Wishlist", wishlistSchema);
