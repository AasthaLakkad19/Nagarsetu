const { z } = require('zod');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');
const ContactMessage = require('../models/ContactMessage');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Department = require('../models/Department');
const Category = require('../models/Category');
const S = require('../services/complaintService');
const { getPage, meta } = require('../utils/pagination');
const { CLOSED } = require('../config/constants');
const { ApiError, asyncHandler } = require('../utils/helpers');

// ---- Notifications ----
exports.listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 20);
  const f = { userId: req.user._id }; if (req.query.unread === 'true') f.isRead = false;
  const [items, total, unread] = await Promise.all([
    Notification.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Notification.countDocuments(f),
    Notification.countDocuments({ userId: req.user._id, isRead: false })]);
  res.json({ success: true, data: items, unreadCount: unread, pagination: meta(total, page, limit) });
});
exports.markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true }, { new: true });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, data: n });
});
exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read' });
});
exports.deleteNotification = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, message: 'Notification deleted' });
});

// ---- Feedback ----
exports.createFeedback = asyncHandler(async (req, res) => {
  const d = z.object({ complaintId: z.string().min(5), rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(1000).optional() }).parse(req.body);
  const c = await S.findComplaint(d.complaintId);
  if (String(c.citizenId) !== String(req.user._id)) throw new ApiError(403, 'You can only review your own complaints');
  if (c.status !== 'Resolved') throw new ApiError(400, 'Feedback can only be given for resolved complaints');
  if (await Feedback.exists({ complaintId: c._id })) throw new ApiError(409, 'Feedback has already been submitted for this complaint');
  const f = await Feedback.create({ complaintId: c._id, citizenId: req.user._id, rating: d.rating, comment: d.comment });
  await S.notify([c.assignedOfficerId], 'New feedback', `${c.complaintId} received a ${d.rating}-star rating.`, 'feedback', c._id);
  res.status(201).json({ success: true, message: 'Thank you for your feedback', data: f });
});
exports.listFeedback = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const f = {};
  if (req.user.role === 'citizen') f.citizenId = req.user._id;
  if (req.query.rating) f.rating = Number(req.query.rating);
  if (req.user.role === 'officer') {
    const ids = await Complaint.find({ $or: [{ assignedOfficerId: req.user._id }, { departmentId: req.user.departmentId }] }).distinct('_id');
    f.complaintId = { $in: ids };
  }
  const [items, total, avg] = await Promise.all([
    Feedback.find(f).populate('complaintId', 'complaintId title').populate('citizenId', 'fullName').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Feedback.countDocuments(f), Feedback.aggregate([{ $match: f }, { $group: { _id: null, avg: { $avg: '$rating' } } }])]);
  if (req.user.role !== 'admin') items.forEach(i => { if (i.citizenId) i.citizenId = req.user.role === 'citizen' ? i.citizenId : undefined; });
  res.json({ success: true, data: items, averageRating: avg[0] ? Math.round(avg[0].avg * 10) / 10 : null, pagination: meta(total, page, limit) });
});

// ---- Contact ----
exports.contact = asyncHandler(async (req, res) => {
  const d = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email(), subject: z.string().trim().min(3).max(150), message: z.string().trim().min(10).max(2000) }).parse(req.body);
  await ContactMessage.create(d);
  res.status(201).json({ success: true, message: 'Thank you! Your message has been received.' });
});

// ---- Public (homepage) ----
exports.stats = asyncHandler(async (req, res) => {
  const [total, resolved, pending, citizens, avg] = await Promise.all([
    Complaint.countDocuments(), Complaint.countDocuments({ status: 'Resolved' }), Complaint.countDocuments({ status: { $nin: CLOSED } }),
    User.countDocuments({ role: 'citizen', isActive: true }),
    Complaint.aggregate([{ $match: { status: 'Resolved', resolvedAt: { $exists: true } } }, { $group: { _id: null, d: { $avg: { $divide: [{ $subtract: ['$resolvedAt', '$submittedAt'] }, 86400000] } } } }])]);
  res.json({ success: true, data: { totalComplaints: total, resolvedComplaints: resolved, pendingComplaints: pending, registeredCitizens: citizens, avgResolutionDays: avg[0] ? Math.round(avg[0].d * 10) / 10 : 0 } });
});
exports.departments = asyncHandler(async (req, res) => res.json({ success: true, data: await Department.find({ isActive: true }).select('name description departmentCode contactEmail contactPhone').sort('name').lean() }));
exports.categories = asyncHandler(async (req, res) => res.json({ success: true, data: await Category.find({ isActive: true }).populate('departmentId', 'name').select('name description subcategories departmentId defaultPriority').sort('name').lean() }));
