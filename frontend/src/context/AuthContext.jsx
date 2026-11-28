import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isDemo } from '../lib/supabase'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const DEMO_KEY = 'cir_demo_user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState('student')
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    if (isDemo) {
      try { setUser(JSON.parse(localStorage.getItem(DEMO_KEY))) } catch { setUser(null) }
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (isDemo || !user) { setRole('student'); return }
    supabase.from('profiles').select('role').eq('id', user.id).single()
      .then(({ data }) => setRole(data?.role || 'student'))
  }, [user])

  const signIn = useCallback(async ({ email, password, name, expectedRole = 'student' }) => {
    email = email.trim().toLowerCase()
    if (isDemo) {
      if (expectedRole === 'admin') {
        throw new Error('Administrator sign-in is unavailable in preview mode. Connect Supabase and use an account approved by the campus administrator.')
      }
      const u = { id: `demo-${email}`, email, user_metadata: { full_name: name || email.split('@')[0] } }
      localStorage.setItem(DEMO_KEY, JSON.stringify(u)); setUser(u)
      return {}
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    if (!data.user) throw new Error('Sign-in succeeded without an account session. Please try again.')

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle()
    if (profileError || !profile) {
      const { error: signOutError } = await supabase.auth.signOut()
      if (profileError) {
        throw new Error(`Could not verify your account access: ${profileError.message}${signOutError ? ` Sign-out also failed: ${signOutError.message}` : ''}`)
      }
      throw new Error(`This account has no campus profile. Ask the campus team for help.${signOutError ? ` Sign-out also failed: ${signOutError.message}` : ''}`)
    }

    if (profile.role !== expectedRole) {
      const { error: signOutError } = await supabase.auth.signOut()
      const requiredRole = expectedRole === 'admin' ? 'administrator' : 'student'
      const assignedRole = profile.role === 'admin' ? 'administrator' : 'student'
      throw new Error(`This account is registered as ${assignedRole}, not ${requiredRole}. Choose the matching sign-in option.${signOutError ? ` Sign-out also failed: ${signOutError.message}` : ''}`)
    }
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

  const requestPasswordReset = useCallback(async (email) => {
    if (isDemo) throw new Error('Password reset is available for accounts connected to Supabase, not browser-only demo accounts.')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/?password-reset=true`
    })
    if (error) throw new Error(error.message)
  }, [])

  const updatePassword = useCallback(async (password) => {
    if (isDemo) throw new Error('Password reset is not available in browser-only demo mode.')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw new Error(error.message)
    setPasswordRecovery(false)
  }, [])

  const signOut = useCallback(async () => {
    if (isDemo) { localStorage.removeItem(DEMO_KEY); setUser(null); return }
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
  }, [])

  const value = {
    user, role, isAdmin: role === 'admin', loading, isDemo, passwordRecovery,
    signIn, signUp, signInWithGoogle, requestPasswordReset, updatePassword, signOut
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
