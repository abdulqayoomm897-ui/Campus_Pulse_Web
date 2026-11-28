export const STATUSES = ['pending', 'in_progress', 'resolved', 'rejected']

export function summarizeIssues(rows) {
  const byStatus = { pending: 0, in_progress: 0, resolved: 0, rejected: 0 }
  const byCategory = {}
  let totalUpvotes = 0

  for (const row of rows) {
    byStatus[row.status] = (byStatus[row.status] || 0) + 1
    byCategory[row.category] = (byCategory[row.category] || 0) + 1
    totalUpvotes += row.upvote_count || 0
  }

  const total = rows.length
  return {
    total,
    byStatus,
    byCategory,
    totalUpvotes,
    resolutionRate: total ? Math.round((byStatus.resolved / total) * 100) : 0
  }
}

export function csvCell(value) {
  let text = value == null ? '' : String(value)
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function validateStatusUpdate(body) {
  const { status, admin_response } = body || {}
  if (!STATUSES.includes(status)) {
    return { error: `status must be one of: ${STATUSES.join(', ')}` }
  }
  if (admin_response != null && (typeof admin_response !== 'string' || admin_response.length > 1000)) {
    return { error: 'admin_response must be text of at most 1000 characters' }
  }
  return { status, admin_response: admin_response?.trim() || null }
}
