const { z } = require('zod');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const SavedIssue = require('../models/SavedIssue');
const S = require('../services/complaintService');
const C = require('./complaintController');
const { verifyImages, remove } = require('../utils/files');
const { getPage, meta } = require('../utils/pagination');
const { PENDING } = require('../config/constants');
const { ApiError, asyncHandler } = require('../utils/helpers');

const pub = (u) => ({ id: u._id, fullName: u.fullName, email: u.email, phone: u.phone, role: u.role, city: u.city, area: u.area,
  profileImage: u.profileImage, departmentId: u.departmentId, notificationPreferences: u.notificationPreferences });

exports.getProfile = (req, res) => res.json({ success: true, data: pub(req.user) });

exports.updateProfile = asyncHandler(async (req, res) => {
  let d;
  try {
    d = z.object({ fullName: z.string().trim().min(2).max(100).optional(), phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid mobile number').optional(),
      city: z.string().trim().max(60).optional(), area: z.string().trim().max(80).optional(),
      emailNotifications: z.coerce.boolean().optional(), inAppNotifications: z.coerce.boolean().optional() }).parse(req.body);
    if (req.file) req.user.profileImage = verifyImages([req.file])[0];
  } catch (e) { if (req.file) remove([req.file]); throw e; }
  const { emailNotifications, inAppNotifications, ...rest } = d;
  Object.assign(req.user, rest);
  if (emailNotifications !== undefined) req.user.notificationPreferences.email = emailNotifications;
  if (inAppNotifications !== undefined) req.user.notificationPreferences.inApp = inAppNotifications;
  await req.user.save();
  res.json({ success: true, message: 'Profile updated', data: pub(req.user) });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const d = z.object({ currentPassword: z.string().min(1),
    newPassword: z.string().min(8).regex(/[A-Z]/).regex(/[a-z]/).regex(/\d/) }).parse(req.body);
  const u = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(d.currentPassword, u.passwordHash))) throw new ApiError(400, 'Current password is incorrect');
  u.passwordHash = await bcrypt.hash(d.newPassword, 12); await u.save();
  res.json({ success: true, message: 'Password changed' });
});

exports.dashboard = asyncHandler(async (req, res) => {
  const me = req.user._id;
  const since = new Date(); since.setMonth(since.getMonth() - 5); since.setDate(1); since.setHours(0, 0, 0, 0);
  const [byStatus, monthly, recent, notifications, unread, resolvedStats] = await Promise.all([
    Complaint.aggregate([{ $match: { citizenId: me } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $match: { citizenId: me, submittedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Complaint.find({ citizenId: me }).populate(S.POPULATE).sort({ submittedAt: -1 }).limit(5).lean(),
    Notification.find({ userId: me }).sort({ createdAt: -1 }).limit(5).lean(),
    Notification.countDocuments({ userId: me, isRead: false }),
    Complaint.aggregate([{ $match: { citizenId: me, status: 'Resolved', resolvedAt: { $exists: true } } },
      { $group: { _id: null, avgHours: { $avg: { $divide: [{ $subtract: ['$resolvedAt', '$submittedAt'] }, 3600000] } } } }])]);
  const count = (s) => byStatus.filter(x => s.includes(x._id)).reduce((a, x) => a + x.count, 0);
  res.json({ success: true, data: {
    totals: { total: count(byStatus.map(x => x._id)), pending: count(PENDING), inProgress: count(['In Progress']), resolved: count(['Resolved']), rejected: count(['Rejected']) },
    byStatus: byStatus.map(x => ({ status: x._id, count: x.count })), monthly: monthly.map(x => ({ month: x._id, count: x.count })),
    recentComplaints: recent, recentNotifications: notifications, unreadNotifications: unread,
    avgResolutionHours: resolvedStats[0] ? Math.round(resolvedStats[0].avgHours * 10) / 10 : null } });
});

exports.complaints = asyncHandler(async (req, res) => {
  const r = await C.runList(req, C.listFilter(req.user, req.query));
  res.json({ success: true, data: r.items, pagination: r.pagination });
});

exports.saved = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const filter = { citizenId: req.user._id };
  const [rows, total] = await Promise.all([
    SavedIssue.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate({ path: 'complaintId', populate: S.POPULATE }).lean(),
    SavedIssue.countDocuments(filter)]);
  res.json({ success: true, data: rows.filter(r => r.complaintId).map(r => S.publicView(r.complaintId)), pagination: meta(total, page, limit) });
});
