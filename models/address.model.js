const mongoose = require("mongoose");

const AddressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  label: String, // "Home", "Office"
  address: String,
  city: String,
  phone: String,
  isDefault: { type: Boolean, default: false },
  coordinates: { lat: Number, lng: Number },
});

module.exports = mongoose.model("Address", AddressSchema);
