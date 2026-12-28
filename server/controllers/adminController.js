const { z } = require('zod');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Department = require('../models/Department');
const Category = require('../models/Category');
const Complaint = require('../models/Complaint');
const Feedback = require('../models/Feedback');
const ActivityLog = require('../models/ActivityLog');
const ContactMessage = require('../models/ContactMessage');
const Notification = require('../models/Notification');
const S = require('../services/complaintService');
const C = require('./complaintController');
const toCsv = require('../utils/csv');
const logActivity = require('../utils/activity');
const { getPage, meta, escapeRegex } = require('../utils/pagination');
const { PRIORITIES, CLOSED, TRANSITIONS } = require('../config/constants');
const { ApiError, asyncHandler } = require('../utils/helpers');

const oid = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');
const pw = z.string().min(8).regex(/[A-Z]/, 'Needs uppercase').regex(/[a-z]/, 'Needs lowercase').regex(/\d/, 'Needs a digit');
const lookup = (from, field, as) => ({ $lookup: { from, localField: field, foreignField: '_id', as } });
const avgHours = { $avg: { $divide: [{ $subtract: ['$resolvedAt', '$submittedAt'] }, 3600000] } };
const overdueExpr = { $cond: [{ $and: [{ $lt: ['$deadline', new Date()] }, { $not: [{ $in: ['$status', CLOSED] }] }] }, 1, 0] };

// ---------- Dashboard & analytics ----------
const analytics = async (from, to) => {
  const match = {};
  if (from || to) { match.submittedAt = {}; if (from) match.submittedAt.$gte = from; if (to) match.submittedAt.$lte = to; }
  const yearAgo = new Date(); yearAgo.setMonth(yearAgo.getMonth() - 11); yearAgo.setDate(1); yearAgo.setHours(0, 0, 0, 0);
  const [byMonth, byCategory, byDepartment, byStatus, trend] = await Promise.all([
    Complaint.aggregate([{ $match: { ...match, submittedAt: match.submittedAt || { $gte: yearAgo } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Complaint.aggregate([{ $match: match }, { $group: { _id: '$categoryId', count: { $sum: 1 } } }, lookup('categories', '_id', 'c'), { $project: { name: { $arrayElemAt: ['$c.name', 0] }, count: 1 } }, { $sort: { count: -1 } }]),
    Complaint.aggregate([{ $match: match }, { $group: { _id: '$departmentId', count: { $sum: 1 }, resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } }, avgHours } }, lookup('departments', '_id', 'd'), { $project: { name: { $arrayElemAt: ['$d.name', 0] }, count: 1, resolved: 1, avgHours: { $round: ['$avgHours', 1] } } }, { $sort: { count: -1 } }]),
    Complaint.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $match: { ...match, status: 'Resolved', resolvedAt: { $gte: yearAgo } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$resolvedAt' } }, resolved: { $sum: 1 }, avgHours } }, { $sort: { _id: 1 } }])]);
  return {
    byMonth: byMonth.map(x => ({ month: x._id, count: x.count })), byCategory: byCategory.map(x => ({ name: x.name || 'Unknown', count: x.count })),
    byDepartment: byDepartment.map(x => ({ name: x.name || 'Unknown', count: x.count, resolved: x.resolved, avgResolutionHours: x.avgHours })),
    byStatus: byStatus.map(x => ({ status: x._id, count: x.count })), resolutionTrend: trend.map(x => ({ month: x._id, resolved: x.resolved, avgHours: Math.round(x.avgHours * 10) / 10 }))
  };
};
exports.analytics = asyncHandler(async (req, res) => {
  const from = req.query.from ? new Date(req.query.from) : null, to = req.query.to ? new Date(new Date(req.query.to).getTime() + 86400000 - 1) : null;
  res.json({ success: true, data: await analytics(from, to) });
});
exports.dashboard = asyncHandler(async (req, res) => {
  const [citizens, officers, departments, total, pending, resolved, overdue, avg, recent, recentUsers, critical, logs, charts] = await Promise.all([
    User.countDocuments({ role: 'citizen' }), User.countDocuments({ role: 'officer' }), Department.countDocuments(),
    Complaint.countDocuments(), Complaint.countDocuments({ status: { $nin: CLOSED } }), Complaint.countDocuments({ status: 'Resolved' }),
    Complaint.countDocuments({ deadline: { $lt: new Date() }, status: { $nin: CLOSED } }),
    Complaint.aggregate([{ $match: { status: 'Resolved', resolvedAt: { $exists: true } } }, { $group: { _id: null, h: avgHours } }]),
    Complaint.find().populate(S.POPULATE).sort({ submittedAt: -1 }).limit(6).lean(),
    User.find({ role: 'citizen' }).sort({ createdAt: -1 }).limit(5).select('fullName email createdAt isActive').lean(),
    Complaint.find({ priority: 'Critical', status: { $nin: CLOSED } }).populate(S.POPULATE).sort({ deadline: 1 }).limit(5).lean(),
    ActivityLog.find().populate('userId', 'fullName role').sort({ createdAt: -1 }).limit(8).lean(), analytics()]);
  res.json({ success: true, data: { totals: { citizens, officers, departments, complaints: total, pending, resolved, overdue, avgResolutionHours: avg[0] ? Math.round(avg[0].h * 10) / 10 : null },
    ...charts, recentComplaints: recent, recentUsers, criticalIssues: critical, recentActivity: logs } });
});

// ---------- Users & officers ----------
exports.users = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const f = {};
  if (req.query.role) f.role = String(req.query.role);
  if (req.query.isActive) f.isActive = req.query.isActive === 'true';
  if (req.query.departmentId) f.departmentId = String(req.query.departmentId);
  if (req.query.q) { const r = new RegExp(escapeRegex(req.query.q), 'i'); f.$or = [{ fullName: r }, { email: r }, { phone: r }]; }
  const [items, total] = await Promise.all([User.find(f).populate('departmentId', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), User.countDocuments(f)]);
  res.json({ success: true, data: items, pagination: meta(total, page, limit) });
});
exports.setUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  const u = await User.findById(req.params.id);
  if (!u) throw new ApiError(404, 'User not found');
  if (u.role === 'admin') throw new ApiError(400, 'Administrator accounts cannot be suspended here');
  u.isActive = isActive; await u.save();
  await logActivity(req.user._id, isActive ? 'ACCOUNT_ACTIVATE' : 'ACCOUNT_SUSPEND', `${u.email} ${isActive ? 'activated' : 'suspended'}`, 'User', String(u._id));
  res.json({ success: true, message: `Account ${isActive ? 'activated' : 'suspended'}` });
});
exports.createOfficer = asyncHandler(async (req, res) => {
  const d = z.object({ fullName: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email(), phone: z.string().regex(/^[6-9]\d{9}$/), password: pw, departmentId: oid }).parse(req.body);
  if (!(await Department.exists({ _id: d.departmentId }))) throw new ApiError(400, 'Department not found');
  if (await User.exists({ email: d.email })) throw new ApiError(409, 'Email is already registered');
  const u = await User.create({ ...d, passwordHash: await bcrypt.hash(d.password, 12), role: 'officer', city: 'Rajkot' });
  await logActivity(req.user._id, 'USER_CREATE', `Officer created: ${u.email}`, 'User', String(u._id));
  res.status(201).json({ success: true, data: { id: u._id, fullName: u.fullName, email: u.email, departmentId: u.departmentId } });
});
exports.updateOfficer = asyncHandler(async (req, res) => {
  const d = z.object({ fullName: z.string().trim().min(2).max(100).optional(), phone: z.string().regex(/^[6-9]\d{9}$/).optional(), departmentId: oid.optional(), isActive: z.boolean().optional() }).parse(req.body);
  const u = await User.findOne({ _id: req.params.id, role: 'officer' });
  if (!u) throw new ApiError(404, 'Officer not found');
  if (d.departmentId && !(await Department.exists({ _id: d.departmentId }))) throw new ApiError(400, 'Department not found');
  Object.assign(u, d); await u.save();
  await logActivity(req.user._id, 'USER_UPDATE', `Officer updated: ${u.email}`, 'User', String(u._id));
  res.json({ success: true, message: 'Officer updated', data: { id: u._id, fullName: u.fullName, departmentId: u.departmentId, isActive: u.isActive } });
});

// ---------- Departments & categories ----------
const deptSchema = z.object({ name: z.string().trim().min(2).max(100), description: z.string().trim().max(500).optional(), departmentCode: z.string().trim().min(2).max(12).toUpperCase(), contactEmail: z.string().trim().email().optional().or(z.literal('')), contactPhone: z.string().trim().max(20).optional(), isActive: z.boolean().optional() });
exports.departments = asyncHandler(async (req, res) => {
  const [items, cc, oc] = await Promise.all([Department.find().sort('name').lean(),
    Complaint.aggregate([{ $group: { _id: '$departmentId', total: { $sum: 1 }, open: { $sum: { $cond: [{ $in: ['$status', CLOSED] }, 0, 1] } } } }]),
    User.aggregate([{ $match: { role: 'officer' } }, { $group: { _id: '$departmentId', n: { $sum: 1 } } }])]);
  res.json({ success: true, data: items.map(d => { const c = cc.find(x => String(x._id) === String(d._id)), o = oc.find(x => String(x._id) === String(d._id));
    return { ...d, stats: { complaints: c ? c.total : 0, openComplaints: c ? c.open : 0, officers: o ? o.n : 0 } }; }) });
});
exports.createDepartment = asyncHandler(async (req, res) => {
  const d = await Department.create(deptSchema.parse(req.body));
  await logActivity(req.user._id, 'DEPARTMENT_CREATE', `Department created: ${d.name}`, 'Department', String(d._id));
  res.status(201).json({ success: true, data: d });
});
exports.updateDepartment = asyncHandler(async (req, res) => {
  const d = await Department.findByIdAndUpdate(req.params.id, deptSchema.partial().parse(req.body), { new: true, runValidators: true });
  if (!d) throw new ApiError(404, 'Department not found');
  await logActivity(req.user._id, 'DEPARTMENT_UPDATE', `Department updated: ${d.name}`, 'Department', String(d._id));
  res.json({ success: true, data: d });
});
exports.deleteDepartment = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const [cx, ox, cat] = await Promise.all([Complaint.exists({ departmentId: id }), User.exists({ departmentId: id }), Category.exists({ departmentId: id })]);
  if (cx || ox || cat) throw new ApiError(409, 'Department has complaints, officers or categories linked to it. Deactivate it instead.');
  const d = await Department.findByIdAndDelete(id);
  if (!d) throw new ApiError(404, 'Department not found');
  await logActivity(req.user._id, 'DEPARTMENT_DELETE', `Department deleted: ${d.name}`, 'Department', String(d._id));
  res.json({ success: true, message: 'Department deleted' });
});
const catSchema = z.object({ name: z.string().trim().min(2).max(100), description: z.string().trim().max(300).optional(), subcategories: z.array(z.string().trim().min(1).max(100)).max(30).optional(), departmentId: oid, defaultPriority: z.enum(PRIORITIES).optional(), isActive: z.boolean().optional() });
exports.categories = asyncHandler(async (req, res) => res.json({ success: true, data: await Category.find().populate('departmentId', 'name').sort('name').lean() }));
exports.createCategory = asyncHandler(async (req, res) => {
  const d = catSchema.parse(req.body);
  if (!(await Department.exists({ _id: d.departmentId }))) throw new ApiError(400, 'Department not found');
  const c = await Category.create(d);
  await Department.updateOne({ _id: d.departmentId }, { $addToSet: { categories: c._id } });
  await logActivity(req.user._id, 'CATEGORY_CREATE', `Category created: ${c.name}`, 'Category', String(c._id));
  res.status(201).json({ success: true, data: c });
});
exports.updateCategory = asyncHandler(async (req, res) => {
  const d = catSchema.partial().parse(req.body);
  const old = await Category.findById(req.params.id);
  if (!old) throw new ApiError(404, 'Category not found');
  if (d.departmentId && !(await Department.exists({ _id: d.departmentId }))) throw new ApiError(400, 'Department not found');
  Object.assign(old, d); await old.save();
  if (d.departmentId) {
    await Department.updateMany({ categories: old._id }, { $pull: { categories: old._id } });
    await Department.updateOne({ _id: d.departmentId }, { $addToSet: { categories: old._id } });
  }
  await logActivity(req.user._id, 'CATEGORY_UPDATE', `Category updated: ${old.name}`, 'Category', String(old._id));
  res.json({ success: true, data: old });
});

// ---------- Complaint management ----------
exports.complaints = asyncHandler(async (req, res) => {
  const r = await C.runList(req, C.listFilter(req.user, req.query));
  res.json({ success: true, data: r.items, pagination: r.pagination });
});
exports.assign = asyncHandler(async (req, res) => {
  const d = z.object({ officerId: oid, departmentId: oid.optional() }).parse(req.body);
  const c = await S.findComplaint(req.params.id);
  if (CLOSED.includes(c.status)) throw new ApiError(400, `A ${c.status.toLowerCase()} complaint cannot be assigned`);
  if (d.departmentId) {
    if (!(await Department.exists({ _id: d.departmentId, isActive: true }))) throw new ApiError(400, 'Department not found or inactive');
    c.departmentId = d.departmentId;
  }
  const officer = await User.findOne({ _id: d.officerId, role: 'officer', isActive: true, departmentId: c.departmentId });
  if (!officer) throw new ApiError(400, 'Officer not found, inactive, or not in the complaint\'s department');
  c.assignedOfficerId = officer._id;
  if (TRANSITIONS[c.status].includes('Assigned')) await S.changeStatus(c, 'Assigned', req.user._id, `Assigned to ${officer.fullName}`);
  else await c.save();
  await S.notify(officer._id, 'New assignment', `Complaint ${c.complaintId} has been assigned to you.`, 'assignment', c._id);
  await S.notify(c.citizenId, 'Complaint assigned', `Your complaint ${c.complaintId} has been assigned to an officer.`, 'status', c._id);
  await logActivity(req.user._id, 'ASSIGN', `${c.complaintId} assigned to ${officer.email}`, 'Complaint', c.complaintId);
  res.json({ success: true, message: 'Complaint assigned', data: { status: c.status, assignedOfficerId: officer._id } });
});
exports.setPriority = asyncHandler(async (req, res) => {
  const { priority } = z.object({ priority: z.enum(PRIORITIES) }).parse(req.body);
  const c = await S.findComplaint(req.params.id);
  const prev = c.priority; c.priority = priority; c.deadline = await S.deadlineFor(priority, c.submittedAt); await c.save();
  await logActivity(req.user._id, 'PRIORITY_CHANGE', `${c.complaintId}: ${prev} -> ${priority}`, 'Complaint', c.complaintId);
  res.json({ success: true, data: { priority: c.priority, deadline: c.deadline } });
});
exports.setStatus = asyncHandler(async (req, res) => {
  const d = z.object({ status: z.enum(['Under Review', 'Assigned', 'In Progress', 'On Hold', 'Rejected']), remarks: z.string().trim().min(3).max(500) }).parse(req.body);
  const c = await S.findComplaint(req.params.id);
  if (d.status === 'Assigned' && !c.assignedOfficerId) throw new ApiError(400, 'Use the assign action to pick an officer first');
  await S.changeStatus(c, d.status, req.user._id, d.remarks);
  res.json({ success: true, data: { status: c.status } });
});

// ---------- Reports ----------
const GROUPS = { daily: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } }, weekly: { $dateToString: { format: '%G-W%V', date: '$submittedAt' } },
  monthly: { $dateToString: { format: '%Y-%m', date: '$submittedAt' } }, yearly: { $dateToString: { format: '%Y', date: '$submittedAt' } },
  category: '$categoryId', department: '$departmentId', area: '$location.area' };
exports.reports = asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'monthly');
  const match = {};
  if (req.query.from || req.query.to) { match.submittedAt = {}; if (req.query.from) match.submittedAt.$gte = new Date(req.query.from); if (req.query.to) match.submittedAt.$lte = new Date(new Date(req.query.to).getTime() + 86400000 - 1); }
  let rows, columns;
  if (GROUPS[type]) {
    const agg = await Complaint.aggregate([{ $match: match }, { $group: { _id: GROUPS[type], total: { $sum: 1 }, resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
      pending: { $sum: { $cond: [{ $in: ['$status', CLOSED] }, 0, 1] } }, overdue: { $sum: overdueExpr }, avgHours } }, { $sort: { _id: 1 } }]);
    const names = {};
    if (type === 'category') (await Category.find({ _id: { $in: agg.map(a => a._id) } }).select('name')).forEach(x => names[x._id] = x.name);
    if (type === 'department') (await Department.find({ _id: { $in: agg.map(a => a._id) } }).select('name')).forEach(x => names[x._id] = x.name);
    rows = agg.map(a => ({ label: names[a._id] || a._id || 'Unknown', total: a.total, resolved: a.resolved, pending: a.pending, overdue: a.overdue, avgResolutionHours: a.avgHours ? Math.round(a.avgHours * 10) / 10 : '' }));
    columns = [{ key: 'label', label: type[0].toUpperCase() + type.slice(1) }, { key: 'total', label: 'Total' }, { key: 'resolved', label: 'Resolved' }, { key: 'pending', label: 'Pending' }, { key: 'overdue', label: 'Overdue' }, { key: 'avgResolutionHours', label: 'Avg resolution (hours)' }];
  } else if (['all', 'resolution', 'overdue'].includes(type)) {
    if (type === 'resolution') match.status = 'Resolved';
    if (type === 'overdue') { match.deadline = { $lt: new Date() }; match.status = { $nin: CLOSED }; }
    const list = await Complaint.find(match).populate(S.POPULATE).sort({ submittedAt: -1 }).limit(5000).lean();
    rows = list.map(c => ({ complaintId: c.complaintId, title: c.title, category: c.categoryId && c.categoryId.name, department: c.departmentId && c.departmentId.name, area: c.location && c.location.area,
      priority: c.priority, status: c.status, officer: c.assignedOfficerId && c.assignedOfficerId.fullName, submittedAt: c.submittedAt, deadline: c.deadline, resolvedAt: c.resolvedAt }));
    columns = ['complaintId:Complaint ID', 'title:Title', 'category:Category', 'department:Department', 'area:Area', 'priority:Priority', 'status:Status', 'officer:Officer', 'submittedAt:Submitted', 'deadline:Deadline', 'resolvedAt:Resolved'].map(s => { const [key, label] = s.split(':'); return { key, label }; });
  } else throw new ApiError(400, 'Unknown report type');
  await logActivity(req.user._id, 'REPORT', `Report generated: ${type}${req.query.format === 'csv' ? ' (CSV)' : ''}`, 'Report', type);
  if (req.query.format === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="nagarsetu-${type}-report.csv"`);
    return res.send('\uFEFF' + toCsv(rows, columns));
  }
  res.json({ success: true, data: { type, columns, rows } });
});

// ---------- Logs, announcements, contact ----------
exports.activityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query, 20);
  const f = {}; if (req.query.action) f.action = String(req.query.action);
  const [items, total] = await Promise.all([ActivityLog.find(f).populate('userId', 'fullName role').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), ActivityLog.countDocuments(f)]);
  res.json({ success: true, data: items, pagination: meta(total, page, limit) });
});
exports.announce = asyncHandler(async (req, res) => {
  const d = z.object({ title: z.string().trim().min(3).max(120), message: z.string().trim().min(5).max(1000), audience: z.enum(['all', 'citizen', 'officer']) }).parse(req.body);
  const users = await User.find({ isActive: true, role: d.audience === 'all' ? { $in: ['citizen', 'officer'] } : d.audience }).select('_id');
  await S.notify(users.map(u => u._id), d.title, d.message, 'announcement');
  await logActivity(req.user._id, 'ANNOUNCEMENT', `Announcement to ${d.audience}: ${d.title}`, 'Notification');
  res.status(201).json({ success: true, message: `Announcement sent to ${users.length} users` });
});
exports.contactMessages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPage(req.query);
  const [items, total] = await Promise.all([ContactMessage.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), ContactMessage.countDocuments()]);
  res.json({ success: true, data: items, pagination: meta(total, page, limit) });
});
exports.updateContactMessage = asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['new', 'read', 'replied']) }).parse(req.body);
  const m = await ContactMessage.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!m) throw new ApiError(404, 'Message not found');
  res.json({ success: true, data: m });
});

// ---------- Map & settings ----------
exports.map = asyncHandler(async (req, res) => {
  const f = { 'location.latitude': { $ne: null }, 'location.longitude': { $ne: null } };
  if (req.query.status) f.status = String(req.query.status);
  const items = await Complaint.find(f).select('complaintId title status priority location.latitude location.longitude location.area').sort({ submittedAt: -1 }).limit(1000).lean();
  res.json({ success: true, data: items });
});
exports.getSettings = asyncHandler(async (req, res) => res.json({ success: true, data: await require('../services/settings').get() }));
exports.updateSettings = asyncHandler(async (req, res) => {
  const h = z.coerce.number().int().min(1).max(2000);
  const d = z.object({ platformName: z.string().trim().min(2).max(80), contactEmail: z.string().trim().email().or(z.literal('')), contactPhone: z.string().trim().max(20), resolutionHours: z.object({ Low: h, Medium: h, High: h, Critical: h }) }).parse(req.body);
  await require('../models/Setting').findByIdAndUpdate('global', d, { upsert: true, new: true });
  require('../services/settings').clear();
  await logActivity(req.user._id, 'SETTINGS_UPDATE', 'System settings updated', 'Setting', 'global');
  res.json({ success: true, message: 'Settings saved', data: await require('../services/settings').get() });
});
