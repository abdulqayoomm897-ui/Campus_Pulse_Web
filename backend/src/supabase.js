import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

export const configured = Boolean(url && key)

// Service-role client bypasses RLS, so it must only be used on the server.
export const supabaseAdmin = configured
  ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  : null
