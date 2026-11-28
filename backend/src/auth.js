import { supabaseAdmin } from './supabase.js'

// Reads "Authorization: Bearer <access token>" and attaches req.user
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return res.status(401).json({ error: 'Missing access token' })

    const { data, error } = await supabaseAdmin.auth.getUser(token)
    if (error || !data?.user) return res.status(401).json({ error: 'Invalid or expired token' })

    const { data: profile } = await supabaseAdmin
      .from('profiles').select('role').eq('id', data.user.id).single()

    req.user = { id: data.user.id, email: data.user.email, role: profile?.role || 'student' }
    next()
  } catch (e) {
    next(e)
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admins only' })
  next()
}
