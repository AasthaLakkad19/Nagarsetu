const { Schema, model } = require('mongoose');
module.exports = model('ComplaintHistory', new Schema({
  complaintId: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true, index: true },
  previousStatus: String,
  newStatus: { type: String, required: true },
  changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  remarks: String,
  images: [String]
}, { timestamps: { createdAt: true, updatedAt: false } }));
