const { Schema, model } = require('mongoose');
module.exports = model('Notification', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: 'info' },
  relatedComplaintId: { type: Schema.Types.ObjectId, ref: 'Complaint' },
  isRead: { type: Boolean, default: false }
}, { timestamps: { createdAt: true, updatedAt: false } }));
