import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { supabaseAdmin, configured } from './supabase.js'
import { requireAuth, requireAdmin } from './auth.js'
import { csvCell, summarizeIssues, validateStatusUpdate } from './report-utils.js'
import { pathToFileURL } from 'node:url'

const PORT = process.env.PORT || 4000

const origins = (process.env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim())
export function createApp() {
  const app = express()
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
      res.json(summarizeIssues(data))
    } catch (e) { next(e) }
  })

  // ---------- Admin: change status ----------
  app.patch('/api/issues/:id/status', requireAuth, requireAdmin, async (req, res, next) => {
    try {
      const update = validateStatusUpdate(req.body)
      if (update.error) return res.status(400).json({ error: update.error })
      const { data, error } = await supabaseAdmin
        .from('issues').update(update).eq('id', req.params.id).select().single()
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

  return app
}

export const app = createApp()

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`))
}
