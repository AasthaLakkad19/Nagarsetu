const { Schema, model } = require('mongoose');
const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'On Hold', 'Resolved', 'Rejected', 'Reopened'];
const s = new Schema({
  complaintId: { type: String, required: true, unique: true, index: true },
  citizenId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, maxlength: 3000 },
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  subcategory: String,
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  assignedOfficerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium', index: true },
  status: { type: String, enum: STATUSES, default: 'Submitted', index: true },
  location: {
    state: String, city: String, area: String, street: String, landmark: String, postalCode: String,
    latitude: { type: Number, min: -90, max: 90 }, longitude: { type: Number, min: -180, max: 180 }
  },
  images: [String],
  resolutionDescription: String,
  resolutionImages: [String],
  deadline: Date,
  submittedAt: { type: Date, default: Date.now },
  resolvedAt: Date
}, { timestamps: true });
s.index({ title: 'text', description: 'text' });
module.exports = model('Complaint', s);
module.exports.STATUSES = STATUSES;
