const { z } = require('zod');
const Complaint = require('../models/Complaint');
const Category = require('../models/Category');
const Comment = require('../models/Comment');
const History = require('../models/ComplaintHistory');
const SavedIssue = require('../models/SavedIssue');
const User = require('../models/User');
const S = require('../services/complaintService');
const { verifyImages, remove } = require('../utils/files');
const { getPage, meta, escapeRegex } = require('../utils/pagination');
const logActivity = require('../utils/activity');
const { ApiError, asyncHandler } = require('../utils/helpers');
const { PRIORITIES, CLOSED, REOPEN_WINDOW_DAYS } = require('../config/constants');

const oid = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');
const num = (min, max) => z.preprocess(v => (v === '' || v == null ? undefined : v), z.coerce.number().min(min).max(max).optional());
const opt = (n) => z.string().trim().max(n).optional();
const createSchema = z.object({
  title: z.string().trim().min(5).max(150), description: z.string().trim().min(10).max(3000),
  categoryId: oid, subcategory: opt(100), priority: z.enum(PRIORITIES).optional(),
  state: z.string().trim().min(2).max(60), city: z.string().trim().min(2).max(60), area: z.string().trim().min(2).max(80),
  street: opt(120), landmark: opt(120), postalCode: z.string().regex(/^\d{6}$/, 'Postal code must be 6 digits').optional().or(z.literal('')),
  latitude: num(-90, 90), longitude: num(-180, 180)
});

exports.listFilter = (user, q) => {
  const f = {};
  if (user.role === 'citizen') f.citizenId = user._id;
  else if (user.role === 'officer') f.$or = [{ assignedOfficerId: user._id }, { departmentId: user.departmentId }];
  for (const k of ['status', 'priority', 'categoryId', 'departmentId', 'assignedOfficerId']) if (q[k] && (user.role !== 'citizen' || k !== 'assignedOfficerId')) f[k] = String(q[k]);
  if (q.area) f['location.area'] = new RegExp(escapeRegex(q.area), 'i');
  if (q.q) { const r = new RegExp(escapeRegex(q.q), 'i'); f.$and = [{ $or: [{ complaintId: r }, { title: r }, { 'location.area': r }] }]; }
  if (q.overdue === 'true') { f.deadline = { $lt: new Date() }; f.status = { $nin: CLOSED }; }
  if (q.from || q.to) {
    f.submittedAt = {};
    if (q.from) f.submittedAt.$gte = new Date(q.from);
    if (q.to) f.submittedAt.$lte = new Date(new Date(q.to).getTime() + 86400000 - 1);
  }
  return f;
};
const SORTS = { newest: { submittedAt: -1 }, oldest: { submittedAt: 1 }, deadline: { deadline: 1 } };
exports.runList = async (req, filter) => {
  const { page, limit, skip } = getPage(req.query);
  const [items, total] = await Promise.all([
    Complaint.find(filter).populate(S.POPULATE).sort(SORTS[req.query.sort] || SORTS.newest).skip(skip).limit(limit).lean(),
    Complaint.countDocuments(filter)]);
  return { items, pagination: meta(total, page, limit) };
};

exports.create = asyncHandler(async (req, res) => {
  let d, images;
  try { d = createSchema.parse(req.body); images = verifyImages(req.files); }
  catch (e) { remove(req.files); throw e; }
  const cat = await Category.findOne({ _id: d.categoryId, isActive: true });
  if (!cat) { remove(req.files); throw new ApiError(400, 'Invalid or inactive category'); }
  let priority = cat.defaultPriority;
  if (d.priority && d.priority !== 'Critical' && S.rank(d.priority) > S.rank(priority)) priority = d.priority;
  const submittedAt = new Date();
  const c = await Complaint.create({
    complaintId: await S.nextComplaintId(), citizenId: req.user._id, title: d.title, description: d.description,
    categoryId: cat._id, subcategory: d.subcategory, departmentId: cat.departmentId, priority, status: 'Submitted',
    location: { state: d.state, city: d.city, area: d.area, street: d.street, landmark: d.landmark, postalCode: d.postalCode || undefined, latitude: d.latitude, longitude: d.longitude },
    images, deadline: await S.deadlineFor(priority, submittedAt), submittedAt });
  await History.create({ complaintId: c._id, newStatus: 'Submitted', changedBy: req.user._id, remarks: 'Complaint submitted' });
  await S.notify(req.user._id, 'Complaint submitted', `Your complaint ${c.complaintId} was submitted successfully.`, 'status', c._id);
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await S.notify(admins.map(a => a._id), 'New complaint', `${c.complaintId}: ${c.title}`, 'new_complaint', c._id);
  res.status(201).json({ success: true, message: 'Complaint submitted', data: { _id: c._id, complaintId: c.complaintId, status: c.status, trackingUrl: `/track/${c.complaintId}` } });
});

exports.list = asyncHandler(async (req, res) => {
  const r = await exports.runList(req, exports.listFilter(req.user, req.query));
  res.json({ success: true, data: r.items, pagination: r.pagination });
});

exports.publicList = asyncHandler(async (req, res) => {
  const f = {};
  for (const k of ['status', 'categoryId']) if (req.query[k]) f[k] = String(req.query[k]);
  if (req.query.area) f['location.area'] = new RegExp(escapeRegex(req.query.area), 'i');
  if (req.query.q) { const r = new RegExp(escapeRegex(req.query.q), 'i'); f.$or = [{ title: r }, { complaintId: r }]; }
  const r = await exports.runList(req, f);
  res.json({ success: true, data: r.items.map(S.publicView), pagination: r.pagination });
});

exports.track = asyncHandler(async (req, res) => {
  const c = await Complaint.findOne({ complaintId: String(req.params.complaintId).toUpperCase() }).populate(S.POPULATE);
  if (!c) throw new ApiError(404, 'No complaint found with this ID');
  const hist = await History.find({ complaintId: c._id }).sort({ createdAt: 1 }).select('newStatus createdAt');
  res.json({ success: true, data: { ...S.publicView(c), timeline: hist.map(h => ({ status: h.newStatus, at: h.createdAt })) } });
});

exports.getOne = asyncHandler(async (req, res) => {
  const c = await S.findComplaint(req.params.id);
  S.requireAccess(req.user, c);
  await c.populate([...S.POPULATE, { path: 'citizenId', select: 'fullName phone email' }]);
  const cf = { complaintId: c._id };
  if (req.user.role === 'citizen') cf.visibility = 'public';
  const [comments, history, feedback] = await Promise.all([
    Comment.find(cf).populate('userId', 'fullName role').sort({ createdAt: 1 }).lean(),
    History.find({ complaintId: c._id }).populate('changedBy', 'fullName role').sort({ createdAt: 1 }).lean(),
    require('../models/Feedback').findOne({ complaintId: c._id }).lean()]);
  const out = c.toObject();
  if (req.user.role === 'citizen') delete out.citizenId;
  res.json({ success: true, data: { ...out, comments, history, feedback } });
});

exports.history = asyncHandler(async (req, res) => {
  const c = await S.findComplaint(req.params.id);
  S.requireAccess(req.user, c);
  const h = await History.find({ complaintId: c._id }).populate('changedBy', 'fullName role').sort({ createdAt: 1 });
  res.json({ success: true, data: h });
});

exports.update = asyncHandler(async (req, res) => {
  const d = z.object({ title: z.string().trim().min(5).max(150).optional(), description: z.string().trim().min(10).max(3000).optional() }).parse(req.body);
  const c = await S.findComplaint(req.params.id);
  S.requireAccess(req.user, c);
  if (c.status !== 'Submitted') throw new ApiError(400, 'A complaint can only be edited while it is still Submitted');
  Object.assign(c, d); await c.save();
  res.json({ success: true, message: 'Complaint updated', data: c });
});

exports.addComment = asyncHandler(async (req, res) => {
  const d = z.object({ message: z.string().trim().min(1).max(1000), visibility: z.enum(['public', 'internal']).optional() }).parse(req.body);
  const c = await S.findComplaint(req.params.id);
  S.requireAccess(req.user, c);
  const visibility = req.user.role === 'citizen' ? 'public' : (d.visibility || 'public');
  const cm = await Comment.create({ complaintId: c._id, userId: req.user._id, message: d.message, visibility });
  if (visibility === 'public') {
    const targets = req.user.role === 'citizen' ? [c.assignedOfficerId] : [c.citizenId];
    await S.notify(targets, 'New comment', `New comment on ${c.complaintId}`, 'comment', c._id);
  }
  res.status(201).json({ success: true, data: cm });
});

exports.reopen = asyncHandler(async (req, res) => {
  const { reason } = z.object({ reason: z.string().trim().min(5).max(500) }).parse(req.body);
  const c = await S.findComplaint(req.params.id);
  S.requireAccess(req.user, c);
  if (c.status !== 'Resolved') throw new ApiError(400, 'Only resolved complaints can be reopened');
  if (Date.now() - new Date(c.resolvedAt).getTime() > REOPEN_WINDOW_DAYS * 86400000) throw new ApiError(400, `Complaints can only be reopened within ${REOPEN_WINDOW_DAYS} days of resolution`);
  await S.changeStatus(c, 'Reopened', req.user._id, reason);
  await S.notify([c.assignedOfficerId], 'Complaint reopened', `${c.complaintId} was reopened by the citizen.`, 'reopen', c._id);
  res.json({ success: true, message: 'Complaint reopened', data: { status: c.status } });
});

exports.toggleSave = asyncHandler(async (req, res) => {
  const c = await S.findComplaint(req.params.id);
  const del = await SavedIssue.findOneAndDelete({ citizenId: req.user._id, complaintId: c._id });
  if (!del) await SavedIssue.create({ citizenId: req.user._id, complaintId: c._id });
  res.json({ success: true, saved: !del });
});
