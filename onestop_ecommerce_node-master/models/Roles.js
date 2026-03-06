const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema({
  role_id: { type: String, required: true, unique: true },
  role_name: { type: String, required: true, unique: true },
  role_display_name: { type: String, required: true },
  is_active: { type: Boolean, default: true },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  created_date: { type: Date, default: Date.now },
  updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updated_date: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Role", roleSchema);
