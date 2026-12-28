const { Schema, model } = require('mongoose');
module.exports = model('Setting', new Schema({
  _id: String, platformName: String, contactEmail: String, contactPhone: String,
  resolutionHours: { Low: Number, Medium: Number, High: Number, Critical: Number }
}, { timestamps: true }));
