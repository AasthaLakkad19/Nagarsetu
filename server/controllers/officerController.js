const { z } = require('zod');
const Complaint = require('../models/Complaint');
const History = require('../models/ComplaintHistory');
const User = require('../models/User');
const S = require('../services/complaintService');
const C = require('./complaintController');
const { verifyImages, remove } = require('../utils/files');
const logActivity = require('../utils/activity');
const { CLOSED } = require('../config/constants');
const { ApiError, asyncHandler } = require('../utils/helpers');

const scope = (u) => ({ $or: [{ assignedOfficerId: u._id }, { departmentId: u.departmentId }] });
const loadOwn = async (req) => {
  const c = await S.findComplaint(req.params.id);
  S.requireAccess(req.user, c);
  return c;
};
const mustBeMine = (c, u) => { if (String(c.assignedOfficerId) !== String(u._id)) throw new ApiError(403, 'This complaint is not assigned to you'); };

exports.dashboard = asyncHandler(async (req, res) => {
  const base = scope(req.user), now = new Date();
  const week = new Date(Date.now() - 6 * 86400000); week.setHours(0, 0, 0, 0);
  const [byStatus, overdue, recent, activity] = await Promise.all([
    Complaint.aggregate([{ $match: base }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.countDocuments({ ...base, deadline: { $lt: now }, status: { $nin: CLOSED } }),
    Complaint.find({ ...base, status: 'Assigned' }).populate(S.POPULATE).sort({ updatedAt: -1 }).limit(5).lean(),
    History.aggregate([{ $match: { changedBy: req.user._id, createdAt: { $gte: week } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }])]);
  const n = (s) => (byStatus.find(x => x._id === s) || { count: 0 }).count;
  res.json({ success: true, data: { totals: { assigned: byStatus.reduce((a, x) => a + x.count, 0), newAssignments: n('Assigned'), inProgress: n('In Progress'), resolved: n('Resolved'), overdue },
    statusDistribution: byStatus.map(x => ({ status: x._id, count: x.count })), weeklyActivity: activity.map(x => ({ date: x._id, count: x.count })), recentAssignments: recent } });
});

exports.complaints = asyncHandler(async (req, res) => {
  const f = C.listFilter(req.user, req.query);
  if (req.query.scope === 'mine') { delete f.$or; f.assignedOfficerId = req.user._id; }
  const r = await C.runList(req, f);
  res.json({ success: true, data: r.items, pagination: r.pagination });
});

exports.accept = asyncHandler(async (req, res) => {
  const c = await loadOwn(req); mustBeMine(c, req.user);
  if (c.status !== 'Assigned') throw new ApiError(400, 'Only complaints in Assigned status can be accepted');
  await S.changeStatus(c, 'In Progress', req.user._id, 'Assignment accepted; work started');
  res.json({ success: true, message: 'Assignment accepted', data: { status: c.status } });
});

exports.reject = asyncHandler(async (req, res) => {
  const { reason } = z.object({ reason: z.string().trim().min(5).max(500) }).parse(req.body);
  const c = await loadOwn(req); mustBeMine(c, req.user);
  if (c.status !== 'Assigned') throw new ApiError(400, 'Only complaints in Assigned status can be rejected');
  c.assignedOfficerId = undefined;
  await S.changeStatus(c, 'Under Review', req.user._id, `Officer declined assignment: ${reason}`);
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await S.notify(admins.map(a => a._id), 'Assignment declined', `${req.user.fullName} declined ${c.complaintId}: ${reason}`, 'reject', c._id);
  res.json({ success: true, message: 'Assignment declined and returned for re-assignment' });
});

exports.status = asyncHandler(async (req, res) => {
  let d, images = [];
  try {
    d = z.object({ status: z.enum(['In Progress', 'On Hold']), remarks: z.string().trim().min(3).max(500) }).parse(req.body);
    images = verifyImages(req.files);
  } catch (e) { remove(req.files); throw e; }
  const c = await loadOwn(req); mustBeMine(c, req.user);
  await S.changeStatus(c, d.status, req.user._id, d.remarks, images);
  res.json({ success: true, message: 'Status updated', data: { status: c.status } });
});

exports.resolve = asyncHandler(async (req, res) => {
  let d, images = [];
  try {
    d = z.object({ resolutionDescription: z.string().trim().min(10).max(2000) }).parse(req.body);
    images = verifyImages(req.files);
    if (!images.length) throw new ApiError(400, 'Upload at least one after-work photograph as evidence');
  } catch (e) { remove(req.files); throw e; }
  const c = await loadOwn(req); mustBeMine(c, req.user);
  if (c.status !== 'In Progress') throw new ApiError(400, 'Complaint must be In Progress before it can be resolved');
  c.resolutionDescription = d.resolutionDescription; c.resolutionImages = images;
  await S.changeStatus(c, 'Resolved', req.user._id, d.resolutionDescription, images);
  res.json({ success: true, message: 'Complaint marked as resolved', data: { status: c.status } });
});

exports.performance = asyncHandler(async (req, res) => {
  const base = scope(req.user);
  const [totals, avg] = await Promise.all([
    Complaint.aggregate([{ $match: base }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $match: { ...base, status: 'Resolved', resolvedAt: { $exists: true } } },
      { $group: { _id: null, h: { $avg: { $divide: [{ $subtract: ['$resolvedAt', '$submittedAt'] }, 3600000] } } } }])]);
  const total = totals.reduce((a, x) => a + x.count, 0), resolved = (totals.find(x => x._id === 'Resolved') || { count: 0 }).count;
  const pending = totals.filter(x => !CLOSED.includes(x._id)).reduce((a, x) => a + x.count, 0);
  res.json({ success: true, data: { totalAssigned: total, totalResolved: resolved, pending,
    avgResolutionHours: avg[0] ? Math.round(avg[0].h * 10) / 10 : null, resolutionPercentage: total ? Math.round((resolved / total) * 1000) / 10 : 0 } });
});
