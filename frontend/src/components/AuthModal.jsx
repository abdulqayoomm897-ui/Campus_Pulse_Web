import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useDialogFocus } from './useDialogFocus'

export default function AuthModal({ onClose, onDone }) {
  const { signIn, signUp, signInWithGoogle, isDemo } = useAuth()
  const dialogRef = useDialogFocus(onClose)
  const [mode, setMode] = useState('signin')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'signup') {
        const res = await signUp(form)
        if (res.needsConfirmation) { setInfo('Account created. Check your email to confirm it, then sign in.'); setMode('signin'); return }
      } else {
        await signIn(form)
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
        <h2 id="auth-title" className="font-display text-xl font-bold">{mode === 'signin' ? 'Sign in to report' : 'Create your account'}</h2>
        <p className="text-sm text-slate-600">Browsing is open to everyone. You need an account to report and upvote.</p>
        <p className="rounded-lg bg-blue-50 p-2 text-xs leading-5 text-blue-900">Your access is set by your account. Only approved campus administrators can see the issue-management dashboard; you do not need to choose a role here.</p>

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
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="a-pass">Password</label>
          <input id="a-pass" type="password" className="field" required minLength={6} value={form.password} onChange={set('password')} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
        </div>

        {error && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-800">{error}</p>}
        {info && <p role="status" className="rounded bg-green-50 p-2 text-sm text-green-800">{info}</p>}

        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
        {!isDemo && (
          <button type="button" className="btn btn-ghost w-full" onClick={() => signInWithGoogle().catch((e) => setError(e.message))}>
            Continue with Google
          </button>
        )}
        <p className="text-center text-sm">
          {mode === 'signin' ? 'New here?' : 'Already registered?'}{' '}
          <button type="button" className="font-semibold underline" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError('') }}>
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
        {isDemo && <p className="text-center text-xs text-slate-500">Demo mode: any email and password works, nothing leaves your browser.</p>}
      </form>
    </div>
  )
}
