const Setting = require('../models/Setting');
const { RESOLUTION_HOURS } = require('../config/constants');
let cache = null, at = 0;
exports.get = async () => {
  if (cache && Date.now() - at < 30000) return cache;
  const s = (await Setting.findById('global').lean()) || {};
  cache = { platformName: s.platformName || 'NagarSetu', contactEmail: s.contactEmail || 'support@nagsetu.demo', contactPhone: s.contactPhone || '0281-2000000', resolutionHours: { ...RESOLUTION_HOURS, ...(s.resolutionHours || {}) } };
  at = Date.now(); return cache;
};
exports.clear = () => { cache = null; };
