const { Schema, model } = require('mongoose');
module.exports = model('Feedback', new Schema({
  complaintId: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true, unique: true },
  citizenId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, maxlength: 1000 }
}, { timestamps: { createdAt: true, updatedAt: false } }));
