import { useState } from 'react'
import { DEMO_CREDENTIALS, useAuth } from '../context/AuthContext'
import { useDialogFocus } from './useDialogFocus'

export default function AuthModal({ onClose, onDone }) {
  const { signIn, signUp, requestPasswordReset, isDemo } = useAuth()
  const dialogRef = useDialogFocus(onClose)
  const [mode, setMode] = useState('signin')
  const [loginAs, setLoginAs] = useState('student')
  const [form, setForm] = useState(() => ({
    name: '',
    email: isDemo ? DEMO_CREDENTIALS.student.email : '',
    password: isDemo ? DEMO_CREDENTIALS.student.password : ''
  }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'forgot') {
        await requestPasswordReset(form.email)
        setInfo('If an account exists for this email, a password reset link is on its way. Check your inbox and spam folder.')
        return
      } else if (mode === 'signup') {
        const res = await signUp({ ...form, expectedRole: 'student' })
        if (res.needsConfirmation) { setInfo('Account created. Check your email to confirm it, then sign in.'); setMode('signin'); return }
      } else {
        await signIn({ ...form, expectedRole: loginAs })
      }
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-navy-900/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form ref={dialogRef} onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-3 rounded-t-xl bg-white p-5 shadow-xl sm:rounded-xl" role="dialog" aria-modal="true" aria-labelledby="auth-title" tabIndex="-1">
        {mode !== 'signup' && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-800">Continue as</legend>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose sign-in type">
              {[
                ['student', 'Student'],
                ['admin', 'Administrator']
              ].map(([role, label]) => (
                <button
                  key={role}
                  type="button"
                  aria-pressed={loginAs === role}
                  className={`btn !rounded-xl !py-2.5 ${loginAs === role ? '!border-[#385f49] !bg-[#edf4e5] !text-[#18362b] ring-2 ring-[#dfe8d4]' : '!border-slate-200 !bg-white !text-slate-600'}`}
                  onClick={() => {
                    setLoginAs(role)
                    setMode('signin')
                    if (isDemo) setForm((current) => ({
                      ...current,
                      ...DEMO_CREDENTIALS[role]
                    }))
                    setError('')
                    setInfo('')
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <h2 id="auth-title" className="font-display text-xl font-bold">
          {mode === 'signin' ? `Sign in as ${loginAs === 'admin' ? 'administrator' : 'student'}` : mode === 'signup' ? 'Create your student account' : 'Reset your password'}
        </h2>
        <p className="text-sm text-slate-600">
          {mode === 'forgot'
            ? 'Enter the email address for your account and we’ll send you a secure password reset link.'
            : mode === 'signup'
              ? 'Create a student account to report issues and support campus reports.'
              : loginAs === 'admin'
                ? 'Sign in with an administrator account approved by the campus team.'
                : 'Browsing is open to everyone. Sign in or create a student account to report and upvote.'}
        </p>
        {isDemo && mode === 'signin' && (
          <p className="rounded-lg bg-emerald-50 p-2 text-xs leading-5 text-emerald-900">
            Demo {loginAs === 'admin' ? 'administrator' : 'student'} credentials:{' '}
            <span className="font-mono">{DEMO_CREDENTIALS[loginAs].email}</span>
            {' / '}
            <span className="font-mono">{DEMO_CREDENTIALS[loginAs].password}</span>
            . Demo data stays in this browser and is not connected to Supabase.
          </p>
        )}
        {!isDemo && mode === 'signin' && loginAs === 'admin' && <p className="rounded-lg bg-amber-50 p-2 text-xs leading-5 text-amber-900">Choosing Administrator does not grant admin access. Your account must already have the administrator role approved by the project owner.</p>}
        {!isDemo && mode === 'signin' && loginAs === 'student' && <p className="rounded-lg bg-blue-50 p-2 text-xs leading-5 text-blue-900">Your account role is checked securely when you sign in. Administrator access is assigned separately by the campus team.</p>}

        {mode === 'signup' && (
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="a-name">Your name</label>
            <input id="a-name" className="field" required value={form.name} onChange={set('name')} autoComplete="name" />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="a-email">Email</label>
          <input id="a-email" type="email" className="field" required value={form.email} onChange={set('email')} autoComplete="email" />
        </div>
        {mode !== 'forgot' && <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="a-pass">Password</label>
          <input id="a-pass" type="password" className="field" required minLength={6} value={form.password} onChange={set('password')} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
        </div>}

        {error && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-800">{error}</p>}
        {info && <p role="status" className="rounded bg-green-50 p-2 text-sm text-green-800">{info}</p>}

        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
        {!isDemo && mode === 'signin' && (
          <button type="button" className="w-full text-center text-sm font-semibold text-[#385f49] underline underline-offset-2" onClick={() => { setMode('forgot'); setError(''); setInfo('') }}>
            Forgot password?
          </button>
        )}
        {mode === 'signin' && loginAs === 'student' && <p className="text-center text-sm">
          New here?{' '}
          <button type="button" className="font-semibold underline" onClick={() => { setMode('signup'); setError(''); setInfo('') }}>
            Create a student account
          </button>
        </p>}
        {mode === 'signin' && loginAs === 'admin' && <p className="text-center text-xs text-slate-500">Need administrator access? Ask the Campus Pulse project owner to approve your account.</p>}
        {mode !== 'signin' && <button type="button" className="w-full text-center text-sm font-semibold underline" onClick={() => { setMode('signin'); setError(''); setInfo('') }}>
          Back to sign in
        </button>}
        {isDemo && <p className="text-center text-xs text-slate-500">Local preview only: student sign-in accepts any email and password; administrator sign-in requires the demo credentials above. Neither account can access live Supabase data.</p>}
      </form>
    </div>
  )
}
