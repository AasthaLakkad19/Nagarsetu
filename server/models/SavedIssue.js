const { Schema, model } = require('mongoose');
const s = new Schema({
  citizenId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  complaintId: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });
s.index({ citizenId: 1, complaintId: 1 }, { unique: true });
module.exports = model('SavedIssue', s);
