const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  product_id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  discount_in_percentage: { type: Number, default: 0 },
  in_stock: { type: Boolean, default: true },
  is_active: { type: Boolean, default: true },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  created_date: { type: Date, default: Date.now },
  updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updated_date: { type: Date, default: Date.now },
  category_id: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
  sub_category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "SubCategory",
  },
  sizes: { type: mongoose.Schema.Types.Mixed },
  thumbnail_url: { type: String },
  image_urls: { type: mongoose.Schema.Types.Mixed },
  is_support_for_rental: { type: Boolean, default: false },
  rental_price: { type: Number }, // Required if is_support_for_rental is true: Rental price per day
  rental_price_period: {
    type: String,
    enum: ["daily", "weekly", "monthly"],
    default: "daily",
  },
  security_deposit: { type: Number }, // Required if is_support_for_rental is true: Security deposit per item
  status: {
    type: String,
    enum: ["PENDING", "HOLD", "APPROVED", "RENTED"],
    default: "APPROVED",
  },
  product_desc: { type: String },
  quantity: { type: Number, default: 0 },
  rented_quantity: { type: Number, default: 0 }, // Track currently rented units
  colors: { type: String }, // Comma separated with hash, e.g., "#333333,#FF0000,#00FF00"
  is_allow_return: { type: Boolean, default: false },
  offer_details: { type: mongoose.Schema.Types.Mixed },
});

// Virtual to calculate available quantity (not stored in DB)
productSchema.virtual("available_quantity").get(function () {
  return (this.quantity || 0) - (this.rented_quantity || 0);
});

// Ensure virtuals are included in JSON output
productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

// Pre-save hook to automatically update in_stock based on available quantity
productSchema.pre("save", function (next) {
  // Calculate available quantity (total quantity - rented quantity)
  const availableQuantity = (this.quantity || 0) - (this.rented_quantity || 0);
  
  // Automatically set in_stock based on available quantity
  // If available quantity is greater than 0, product is in stock
  // If available quantity is 0 or less, product is out of stock
  this.in_stock = availableQuantity > 0;
  
  // Update updated_date on save
  this.updated_date = new Date();
  
  next();
});


module.exports = mongoose.model("Product", productSchema);
