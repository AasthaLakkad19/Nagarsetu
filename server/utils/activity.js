const ActivityLog = require('../models/ActivityLog');
module.exports = async function logActivity(userId, action, description, entityType, entityId) {
  try { await ActivityLog.create({ userId, action, description, entityType, entityId }); }
  catch (e) { console.error('Activity log failed:', e.message); }
};
