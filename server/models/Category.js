const { Schema, model } = require('mongoose');
module.exports = model('Category', new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: String,
  subcategories: [String],
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  defaultPriority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true }));
