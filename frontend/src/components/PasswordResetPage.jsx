import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function PasswordResetPage({ recoveryReady, onBack, onComplete }) {
  const { updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [checkingLink, setCheckingLink] = useState(true)

  useEffect(() => {
    if (recoveryReady) {
      setCheckingLink(false)
      return undefined
    }
    const timer = setTimeout(() => setCheckingLink(false), 5000)
    return () => clearTimeout(timer)
  }, [recoveryReady])

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Choose a password with at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match. Check both fields and try again.')
      return
    }

    setBusy(true)
    try {
      await updatePassword(password)
      onComplete()
    } catch (updateError) {
      setError(updateError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f5f7f3] px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-[#dfe8d4] bg-white p-6 shadow-lg sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#577663]">COMSATS Lahore · Campus Pulse</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#18362b]">Choose a new password</h1>

        {checkingLink ? (
          <p role="status" className="mt-4 text-sm leading-6 text-slate-600">Checking your secure reset link…</p>
        ) : !recoveryReady ? (
          <>
            <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              This password reset link is invalid or has expired. Request a new link and open the newest email.
            </p>
            <button type="button" className="btn btn-dark mt-5 w-full" onClick={onBack}>Return to sign in</button>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-6 text-slate-600">Use at least 6 characters, then enter it again to confirm.</p>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <div>
                <label htmlFor="reset-password" className="mb-1 block text-sm font-medium text-slate-800">New password</label>
                <input id="reset-password" className="field" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
              </div>
              <div>
                <label htmlFor="reset-password-confirm" className="mb-1 block text-sm font-medium text-slate-800">Confirm new password</label>
                <input id="reset-password-confirm" className="field" type="password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
              </div>
              {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
              <button type="submit" className="btn btn-dark w-full" disabled={busy}>
                {busy ? 'Updating password…' : 'Update password'}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  )
}
