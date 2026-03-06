const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  category_id: { type: String, required: true, unique: true },
  category_name: { type: String, required: true },
  category_code: { type: String, required: true, unique: true },
  image_url: { type: String },
});

module.exports = mongoose.model("Category", categorySchema);
