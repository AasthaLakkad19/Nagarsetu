exports.getPage = (q, def = 10) => {
  const page = Math.max(parseInt(q.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(q.limit) || def, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};
exports.meta = (total, page, limit) => ({ total, page, limit, pages: Math.ceil(total / limit) });
exports.escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
