import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// No keys set -> DEMO MODE: everything is stored in this browser only.
export const isDemo = !url || !key
export const supabase = isDemo ? null : createClient(url, key)
