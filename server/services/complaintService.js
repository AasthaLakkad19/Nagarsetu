const Counter = require('../models/Counter');
const Complaint = require('../models/Complaint');
const History = require('../models/ComplaintHistory');
const Notification = require('../models/Notification');
const logActivity = require('../utils/activity');
const { ApiError } = require('../utils/helpers');
const { TRANSITIONS, PRIORITIES, RESOLUTION_HOURS } = require('../config/constants');

const HEX = /^[0-9a-f]{24}$/i;
exports.findComplaint = async (id) => {
  const c = HEX.test(id) ? await Complaint.findById(id) : await Complaint.findOne({ complaintId: String(id) });
  if (!c) throw new ApiError(404, 'Complaint not found');
  return c;
};
exports.canAccess = (u, c) =>
  u.role === 'admin' ||
  (u.role === 'citizen' && String(c.citizenId) === String(u._id)) ||
  (u.role === 'officer' && (String(c.assignedOfficerId) === String(u._id) || String(c.departmentId) === String(u.departmentId)));
exports.requireAccess = (u, c) => { if (!exports.canAccess(u, c)) throw new ApiError(403, 'You do not have access to this complaint'); };

exports.nextComplaintId = async () => {
  const year = new Date().getFullYear(), key = `complaint-${year}`;
  const existing = await Complaint.countDocuments({ complaintId: new RegExp(`^NS-${year}-`) });
  await Counter.updateOne({ _id: key }, { $max: { seq: existing } }, { upsert: true });
  for (let i = 0; i < 20; i++) {
    const c = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { new: true });
    const id = `NS-${year}-${String(c.seq).padStart(6, '0')}`;
    if (!(await Complaint.exists({ complaintId: id }))) return id;
  }
  throw new Error('Could not generate complaint ID');
};
exports.deadlineFor = async (priority, from = new Date()) => { const st = await require('./settings').get(); return new Date(from.getTime() + st.resolutionHours[priority] * 3600000); };
exports.rank = (p) => PRIORITIES.indexOf(p);

exports.notify = async (userIds, title, message, type = 'info', relatedComplaintId) => {
  const ids = [].concat(userIds).filter(Boolean);
  if (ids.length) await Notification.insertMany(ids.map(userId => ({ userId, title, message, type, relatedComplaintId })));
};

exports.changeStatus = async (c, newStatus, userId, remarks, images = []) => {
  if (!(TRANSITIONS[c.status] || []).includes(newStatus))
    throw new ApiError(400, `Cannot change status from "${c.status}" to "${newStatus}"`);
  const prev = c.status;
  c.status = newStatus;
  if (newStatus === 'Resolved') c.resolvedAt = new Date();
  if (newStatus === 'Reopened') c.resolvedAt = undefined;
  await c.save();
  await History.create({ complaintId: c._id, previousStatus: prev, newStatus, changedBy: userId, remarks, images });
  if (String(userId) !== String(c.citizenId))
    await exports.notify(c.citizenId, `Complaint ${newStatus}`, `Your complaint ${c.complaintId} is now ${newStatus}.`, 'status', c._id);
  await logActivity(userId, 'STATUS_CHANGE', `${c.complaintId}: ${prev} -> ${newStatus}`, 'Complaint', c.complaintId);
  return c;
};

exports.publicView = (c) => ({
  complaintId: c.complaintId, title: c.title, description: c.description,
  category: c.categoryId && c.categoryId.name, department: c.departmentId && c.departmentId.name,
  status: c.status, priority: c.priority,
  location: c.location && { state: c.location.state, city: c.location.city, area: c.location.area, latitude: c.location.latitude, longitude: c.location.longitude },
  images: c.images, submittedAt: c.submittedAt, updatedAt: c.updatedAt, resolvedAt: c.resolvedAt,
  resolutionDescription: c.resolutionDescription, resolutionImages: c.resolutionImages
});
exports.POPULATE = [{ path: 'categoryId', select: 'name' }, { path: 'departmentId', select: 'name' }, { path: 'assignedOfficerId', select: 'fullName' }];
