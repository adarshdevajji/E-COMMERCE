const mongoose = require("mongoose");

const subCategorySchema = new mongoose.Schema({
  sub_category_id: { type: String, required: true, unique: true },
  sub_category_name: { type: String, required: true },
  sub_category_code: { type: String, required: true, unique: true },
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    required: true,
  },
  image_url: { type: String },
  is_active: { type: Boolean, default: true },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  created_date: { type: Date, default: Date.now },
  updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updated_date: { type: Date, default: Date.now },
});

module.exports = mongoose.model("SubCategory", subCategorySchema);
