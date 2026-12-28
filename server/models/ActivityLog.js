const { Schema, model } = require('mongoose');
module.exports = model('ActivityLog', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  action: { type: String, required: true },
  description: String, entityType: String, entityId: String
}, { timestamps: { createdAt: true, updatedAt: false } }));
