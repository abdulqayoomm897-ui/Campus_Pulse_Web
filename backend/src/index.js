import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { supabaseAdmin, configured } from './supabase.js'
import { requireAuth, requireAdmin } from './auth.js'

const app = express()
const PORT = process.env.PORT || 4000
const STATUSES = ['pending', 'in_progress', 'resolved', 'rejected']

const origins = (process.env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim())
app.use(cors({ origin: origins.includes('*') ? true : origins }))
app.use(express.json({ limit: '100kb' }))

// Every route except /api/health needs Supabase to be configured
app.use('/api', (req, res, next) => {
  if (!configured && req.path !== '/health') {
    return res.status(503).json({ error: 'Backend is missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY' })
  }
  next()
})

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'campus-issue-reporter-api', supabaseConfigured: configured })
})

// ---------- Public stats (used for dashboards / README demo) ----------
app.get('/api/stats', async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin.from('issues').select('status, category, upvote_count')
    if (error) throw error
    const byStatus = { pending: 0, in_progress: 0, resolved: 0, rejected: 0 }
    const byCategory = {}
    let totalUpvotes = 0
    for (const row of data) {
      byStatus[row.status] = (byStatus[row.status] || 0) + 1
      byCategory[row.category] = (byCategory[row.category] || 0) + 1
      totalUpvotes += row.upvote_count
    }
    const total = data.length
    const resolutionRate = total ? Math.round((byStatus.resolved / total) * 100) : 0
    res.json({ total, byStatus, byCategory, totalUpvotes, resolutionRate })
  } catch (e) { next(e) }
})

// ---------- Admin: change status ----------
app.patch('/api/issues/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { status, admin_response } = req.body || {}
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` })
    }
    if (admin_response != null && (typeof admin_response !== 'string' || admin_response.length > 1000)) {
      return res.status(400).json({ error: 'admin_response must be text of at most 1000 characters' })
    }
    const { data, error } = await supabaseAdmin
      .from('issues').update({ status, admin_response: admin_response?.trim() || null }).eq('id', req.params.id).select().single()
    if (error) throw error
    res.json(data)
  } catch (e) { next(e) }
})

// ---------- Admin: delete (spam / duplicates) ----------
app.delete('/api/issues/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { error } = await supabaseAdmin.from('issues').delete().eq('id', req.params.id)
    if (error) throw error
    res.status(204).end()
  } catch (e) { next(e) }
})

// ---------- Admin: CSV export ----------
const csvCell = (v) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@]/.test(s)) s = "'" + s // block spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`
}

app.get('/api/issues/export.csv', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('issues').select('*').order('created_at', { ascending: false })
    if (error) throw error
    const cols = ['id', 'tracking_id', 'title', 'category', 'status', 'priority', 'upvote_count', 'lat', 'lng', 'location_name', 'location_details', 'description', 'image_url', 'admin_response', 'created_at', 'updated_at']
    const lines = [cols.join(','), ...data.map((r) => cols.map((c) => csvCell(r[c])).join(','))]
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="campus-issues.csv"')
    res.send(lines.join('\n'))
  } catch (e) { next(e) }
})

// ---------- Errors ----------
app.use((req, res) => res.status(404).json({ error: 'Not found' }))
app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: err.message || 'Server error' })
})

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`))
