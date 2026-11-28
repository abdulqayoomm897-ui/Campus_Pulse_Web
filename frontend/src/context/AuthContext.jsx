import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isDemo } from '../lib/supabase'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const DEMO_KEY = 'cir_demo_user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState('student')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemo) {
      try { setUser(JSON.parse(localStorage.getItem(DEMO_KEY))) } catch { setUser(null) }
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (isDemo || !user) { setRole('student'); return }
    supabase.from('profiles').select('role').eq('id', user.id).single()
      .then(({ data }) => setRole(data?.role || 'student'))
  }, [user])

  const signIn = useCallback(async ({ email, password, name }) => {
    email = email.trim().toLowerCase()
    if (isDemo) {
      const u = { id: `demo-${email}`, email, user_metadata: { full_name: name || email.split('@')[0] } }
      localStorage.setItem(DEMO_KEY, JSON.stringify(u)); setUser(u)
      return {}
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    return {}
  }, [])

  const signUp = useCallback(async ({ email, password, name }) => {
    email = email.trim().toLowerCase()
    if (isDemo) return signIn({ email, password, name })
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
    if (error) throw new Error(error.message)
    // If email confirmation is ON in Supabase, there is no session yet.
    return { needsConfirmation: !data.session }
  }, [signIn])

  const signInWithGoogle = useCallback(async () => {
    if (isDemo) throw new Error('Google sign-in needs Supabase. Use email in demo mode.')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) throw new Error(error.message)
  }, [])

  const signOut = useCallback(async () => {
    if (isDemo) { localStorage.removeItem(DEMO_KEY); setUser(null); return }
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
  }, [])

  const value = { user, role, isAdmin: role === 'admin', loading, isDemo, signIn, signUp, signInWithGoogle, signOut }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
