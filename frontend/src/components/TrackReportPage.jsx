import { useEffect, useState } from 'react'
import { findIssueByTrackingId, subscribeIssue } from '../lib/api'
import { catById, statusById, STATUSES } from '../lib/constants'

const dateLabel = (value) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export default function TrackReportPage({ initialTrackingId = '', onBack, isDemo }) {
  const [trackingId, setTrackingId] = useState(initialTrackingId)
  const [issue, setIssue] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (initialTrackingId) lookup(undefined, initialTrackingId)
  }, [initialTrackingId])

  useEffect(() => {
    if (!issue?.id) return undefined
    let active = true
    const refresh = async () => {
      try {
        const latest = await findIssueByTrackingId(issue.tracking_id)
        if (active) {
          setIssue(latest)
          setError('')
        }
      } catch (refreshError) {
        if (active) setError(`Could not refresh this report: ${refreshError.message}`)
      }
    }
    const unsubscribe = subscribeIssue(issue.id, refresh)
    return () => {
      active = false
      unsubscribe()
    }
  }, [issue?.id, issue?.tracking_id])

  async function lookup(event, value = trackingId) {
    event?.preventDefault()
    setTrackingId(value)
    setIssue(null)
    setError('')
    setCopied(false)
    setLoading(true)
    try {
      const report = await findIssueByTrackingId(value)
      setIssue(report)
      setTrackingId(report.tracking_id)
    } catch (lookupError) {
      setError(lookupError.message)
    } finally {
      setLoading(false)
    }
  }

  async function copyTrackingId() {
    try {
      await navigator.clipboard.writeText(issue.tracking_id)
      setCopied(true)
    } catch {
      setError('Could not copy automatically. You can select and copy the tracking ID above.')
    }
  }

  const category = issue && catById(issue.category)
  const status = issue && statusById(issue.status)
  const history = issue?.status_history?.length
    ? issue.status_history
    : [{ status: issue?.status || 'pending', response: issue?.admin_response, created_at: issue?.created_at }]

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7f3] px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-4xl">
        <button type="button" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#385f49] hover:text-[#18362b]" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to campus
        </button>

        <section className="rounded-2xl bg-gradient-to-r from-[#10231f] to-[#294b3b] px-5 py-6 text-white shadow-lg shadow-[#18362b]/10 sm:px-8 sm:py-8">
          <span className="text-xs font-bold uppercase tracking-[.18em] text-[#dfe8d4]">COMSATS Lahore · Report follow-up</span>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{issue ? 'Your report is on its way' : 'Track a campus report'}</h1>
          <p className="mt-2 text-sm leading-6 text-blue-50">{issue ? 'Keep this tracking ID to check for future status updates.' : 'Enter the tracking ID you received after submitting your report.'}</p>
        </section>

        {isDemo && <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Preview mode:</strong> these reports exist only in this browser. Supabase setup is required for shared, permanent tracking.</p>}

        <form onSubmit={lookup} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <label htmlFor="tracking-id" className="mb-2 block text-sm font-semibold text-slate-800">Report tracking ID</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="tracking-id" className="field !rounded-xl !border-slate-300 !px-4 !py-3 font-mono uppercase tracking-wide" required maxLength={20} placeholder="CUI-XXXXXXXXXXXXXXXX" value={trackingId} onChange={(event) => setTrackingId(event.target.value.toUpperCase())} />
            <button type="submit" className="btn !shrink-0 !rounded-xl !bg-[#18362b] !px-6 !py-3 !text-white hover:!bg-[#294b3b]" disabled={loading}>
              {loading ? 'Looking up…' : 'Track report'}
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">The tracking ID is shown in your submission confirmation.</p>
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        </form>

        {issue && <p className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-900" role="status">Report found. Its current status is <strong>{status.label}</strong>.</p>}

        {issue && (
          <div className="mt-6 space-y-5">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#f8fafc] p-5 sm:px-7">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tracking ID</p>
                  <p className="mt-1 font-mono text-lg font-bold tracking-wide text-[#385f49]" aria-label="Your report tracking ID">{issue.tracking_id}</p>
                </div>
                <button type="button" onClick={copyTrackingId} className="btn !rounded-lg !border-slate-200 !bg-white !text-slate-700 hover:!bg-slate-50">{copied ? 'Copied' : 'Copy ID'}</button>
              </div>
              {copied && <p className="px-5 pt-3 text-sm font-medium text-green-700 sm:px-7" role="status">Tracking ID copied. Save it to check your report later.</p>}

              <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[1fr_260px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.tone}`}>{status.label}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">{issue.priority} priority</span>
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-slate-900">{issue.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{issue.description}</p>
                  <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs font-medium text-slate-500">Category</dt><dd className="mt-1 font-semibold text-slate-800">{category.icon} {category.label}</dd></div>
                    <div><dt className="text-xs font-medium text-slate-500">Campus area</dt><dd className="mt-1 font-semibold text-slate-800">{issue.location_name}</dd></div>
                    {issue.location_details && <div><dt className="text-xs font-medium text-slate-500">Nearby detail</dt><dd className="mt-1 font-semibold text-slate-800">{issue.location_details}</dd></div>}
                    <div><dt className="text-xs font-medium text-slate-500">Submitted</dt><dd className="mt-1 font-semibold text-slate-800">{dateLabel(issue.created_at)}</dd></div>
                  </dl>
                </div>
                {issue.image_url && <img src={issue.image_url} alt={`Photo submitted with report: ${issue.title}`} className="max-h-64 w-full rounded-xl border border-slate-100 object-cover md:max-h-56" />}
              </div>
              {issue.admin_response && <div className="border-t border-[#dfe8d4] bg-[#f7faf4] px-5 py-4 sm:px-7"><p className="text-xs font-bold uppercase tracking-wide text-[#385f49]">Campus team response</p><p className="mt-1 text-sm leading-6 text-slate-700">{issue.admin_response}</p></div>}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="status-history-title">
              <h2 id="status-history-title" className="font-display text-lg font-bold text-slate-900">Status updates</h2>
              <ol className="mt-5 space-y-0">
                {history.map((event, index) => {
                  const eventStatus = statusById(event.status)
                  return (
                    <li key={`${event.status}-${event.created_at}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
                      {index < history.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-px bg-slate-200" aria-hidden="true" />}
                      <span className="relative z-10 mt-0.5 h-6 w-6 shrink-0 rounded-full border-4 border-white shadow-sm" style={{ backgroundColor: eventStatus.color }} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">{eventStatus.label}</p>
                        <p className="mt-1 text-xs text-slate-500">{dateLabel(event.created_at)}</p>
                        {event.response && <p className="mt-2 text-sm leading-5 text-slate-600">{event.response}</p>}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>

            <button type="button" className="btn !rounded-xl !bg-[#1d5e8d] !px-5 !py-3 !text-white hover:!bg-[#174b73]" onClick={onBack}>Return to campus map</button>
          </div>
        )}
      </div>
    </main>
  )
}
