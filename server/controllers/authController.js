const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { z } = require('zod');
const v = require('../validators/auth');
const logActivity = require('../utils/activity');
const { sendMail } = require('../utils/mailer');
const { ApiError, asyncHandler } = require('../utils/helpers');

const publicUser = (u) => ({ id: u._id, fullName: u.fullName, email: u.email, phone: u.phone, role: u.role,
  city: u.city, area: u.area, profileImage: u.profileImage, departmentId: u.departmentId });

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const issueVerification = async (user) => {
  const raw = crypto.randomBytes(32).toString('hex');
  user.verifyTokenHash = sha(raw); user.verifyTokenExpires = new Date(Date.now() + 24 * 3600 * 1000);
  await user.save();
  const link = `${process.env.CLIENT_URL}/verify-email?token=${raw}`;
  await sendMail({ to: user.email, subject: 'Verify your NagarSetu email address',
    text: `Hello ${user.fullName},\n\nPlease verify your email to activate your NagarSetu account:\n${link}\n\nThis link is valid for 24 hours. If you did not register, ignore this email.`,
    html: `<p>Hello ${user.fullName.replace(/[<>&]/g, '')},</p><p>Please verify your email to activate your NagarSetu account:</p><p><a href="${link}">Verify my email</a></p><p>This link is valid for 24 hours. If you did not register, ignore this email.</p>` });
};

const sendToken = (res, user, remember) => {
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: remember ? '30d' : (process.env.JWT_EXPIRES_IN || '7d') });
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    maxAge: (remember ? 30 : 7) * 86400000 });
};

exports.register = asyncHandler(async (req, res) => {
  const d = v.register.parse(req.body);
  if (await User.findOne({ email: d.email })) throw new ApiError(409, 'Email is already registered');
  const user = await User.create({ ...d, passwordHash: await bcrypt.hash(d.password, 12), role: 'citizen', emailVerified: false }); // role is never taken from the client
  await issueVerification(user);
  await logActivity(user._id, 'REGISTER', `Citizen registered: ${user.email}`, 'User', String(user._id));
  res.status(201).json({ success: true, message: 'Registration successful. Please check your email and click the verification link before logging in.', data: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const d = v.login.parse(req.body);
  const user = await User.findOne({ email: d.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(d.password, user.passwordHash))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Your account is suspended. Contact support.');
  if (user.emailVerified === false) throw new ApiError(403, 'Please verify your email address before logging in. Check your inbox for the verification link.', undefined, 'EMAIL_NOT_VERIFIED');
  sendToken(res, user, d.remember);
  await logActivity(user._id, 'LOGIN', `${user.role} logged in`, 'User', String(user._id));
  res.json({ success: true, data: publicUser(user) });
});

exports.logout = (req, res) => { res.clearCookie('token'); res.json({ success: true, message: 'Logged out' }); };
exports.me = (req, res) => res.json({ success: true, data: publicUser(req.user) });

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = v.forgot.parse(req.body);
  const user = await User.findOne({ email });
  if (user) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = crypto.createHash('sha256').update(raw).digest('hex');
    user.resetTokenExpires = new Date(Date.now() + 30 * 60000);
    await user.save();
    const link = `${process.env.CLIENT_URL}/reset-password?token=${raw}`;
    await sendMail({ to: email, subject: 'Reset your NagarSetu password', text: `Use this link to reset your password (valid for 30 minutes):\n${link}\n\nIf you did not ask for this, ignore this email.`,
      html: `<p>Use this link to reset your password (valid for 30 minutes):</p><p><a href="${link}">Reset password</a></p><p>If you did not ask for this, ignore this email.</p>` });
  }
  res.json({ success: true, message: 'If that email is registered, a reset link has been sent.' }); // same response either way
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const d = v.reset.parse(req.body);
  const hash = crypto.createHash('sha256').update(d.token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select('+resetTokenHash +resetTokenExpires');
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');
  user.passwordHash = await bcrypt.hash(d.password, 12);
  user.resetTokenHash = undefined; user.resetTokenExpires = undefined;
  user.emailVerified = true; // they received the reset email, so the address is proven
  await user.save();
  await logActivity(user._id, 'PASSWORD_RESET', 'Password reset completed', 'User', String(user._id));
  res.json({ success: true, message: 'Password updated. You can now log in.' });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const { token } = z.object({ token: z.string().min(20).max(200) }).parse(req.body);
  const user = await User.findOne({ verifyTokenHash: sha(token), verifyTokenExpires: { $gt: new Date() } }).select('+verifyTokenHash +verifyTokenExpires');
  if (!user) throw new ApiError(400, 'This verification link is invalid or has expired. Request a new one from the login page.');
  user.emailVerified = true; user.verifyTokenHash = undefined; user.verifyTokenExpires = undefined;
  await user.save();
  await logActivity(user._id, 'EMAIL_VERIFIED', `Email verified: ${user.email}`, 'User', String(user._id));
  res.json({ success: true, message: 'Email verified. You can now log in.' });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  const { email } = v.forgot.parse(req.body);
  const user = await User.findOne({ email }).select('+verifyTokenExpires');
  const lastSent = user && user.verifyTokenExpires ? user.verifyTokenExpires.getTime() - 24 * 3600 * 1000 : 0;
  if (user && user.emailVerified === false && Date.now() - lastSent > 60 * 1000) await issueVerification(user); // at most one email per minute
  res.json({ success: true, message: 'If that account needs verification, a new link has been sent.' }); // same reply either way
});
