const { Schema, model } = require('mongoose');
module.exports = model('Comment', new Schema({
  complaintId: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true, maxlength: 1000 },
  visibility: { type: String, enum: ['public', 'internal'], default: 'public' }
}, { timestamps: { createdAt: true, updatedAt: false } }));
