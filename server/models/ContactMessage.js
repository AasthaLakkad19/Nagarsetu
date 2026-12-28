const { Schema, model } = require('mongoose');
module.exports = model('ContactMessage', new Schema({
  name: { type: String, required: true }, email: { type: String, required: true },
  subject: { type: String, required: true }, message: { type: String, required: true },
  status: { type: String, enum: ['new', 'read', 'replied'], default: 'new' }
}, { timestamps: { createdAt: true, updatedAt: false } }));
