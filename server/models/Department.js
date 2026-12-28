const { Schema, model } = require('mongoose');
module.exports = model('Department', new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: String,
  departmentCode: { type: String, required: true, unique: true, uppercase: true },
  categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  contactEmail: String,
  contactPhone: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true }));
