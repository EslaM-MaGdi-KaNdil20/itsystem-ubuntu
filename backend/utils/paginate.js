/**
 * Build pagination parameters from query string.
 * Returns null if no pagination requested (backward compatible).
 * Usage: const pag = paginate(req.query); // null or { limit, offset, page, pageSize }
 */
function paginate(query) {
  if (!query.page && !query.pageSize && !query.limit) return null;
  const page = Math.max(1, parseInt(query.page) || 1);
  const pageSize = Math.min(200, Math.max(1, parseInt(query.pageSize || query.limit) || 50));
  const offset = (page - 1) * pageSize;
  return { limit: pageSize, offset, page, pageSize };
}

/**
 * Wrap a response with pagination metadata.
 * Usage: res.json(paginatedResponse(rows, totalCount, page, pageSize));
 */
function paginatedResponse(rows, totalCount, page, pageSize) {
  return {
    data: rows,
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
  };
}

module.exports = { paginate, paginatedResponse };
