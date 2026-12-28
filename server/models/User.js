const { Schema, model } = require('mongoose');
const s = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['citizen', 'officer', 'admin'], default: 'citizen', index: true },
  profileImage: String,
  city: String,
  area: String,
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
  isActive: { type: Boolean, default: true },
  notificationPreferences: { email: { type: Boolean, default: true }, inApp: { type: Boolean, default: true } },
  emailVerified: { type: Boolean, default: true }, // new self-registered citizens are created with false
  verifyTokenHash: { type: String, select: false },
  verifyTokenExpires: { type: Date, select: false },
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false }
}, { timestamps: true });
module.exports = model('User', s);
