import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, STATUSES, catById, statusById } from '../lib/constants'

function ReportRow({ issue, onStatus, onDelete, saving }) {
  const [status, setStatus] = useState(issue.status === 'open' ? 'pending' : issue.status)
  const [response, setResponse] = useState(issue.admin_response || '')
  useEffect(() => {
    setStatus(issue.status === 'open' ? 'pending' : issue.status)
    setResponse(issue.admin_response || '')
  }, [issue.status, issue.admin_response])
  const changed = status !== (issue.status === 'open' ? 'pending' : issue.status) || response.trim() !== (issue.admin_response || '')
  const category = catById(issue.category)

  async function save() {
    if (!changed || saving) return
    await onStatus(issue, status, response)
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        {issue.image_url && (
          <a className="block shrink-0 self-start" href={issue.image_url} target="_blank" rel="noreferrer" aria-label={`Open photo for ${issue.title}`}>
            <img src={issue.image_url} alt={`Evidence for ${issue.title}`} className="h-36 w-full rounded-xl border border-slate-100 bg-slate-50 object-cover sm:w-44" loading="lazy" />
          </a>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-semibold tracking-wide text-slate-500">{issue.tracking_id || 'No tracking ID'}</p>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{issue.title}</h3>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusById(issue.status).tone}`}>{statusById(issue.status).label}</span>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{issue.description}</p>
          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <div><dt className="inline text-slate-500">Category: </dt><dd className="inline font-semibold text-slate-800">{category.icon} {category.label}</dd></div>
            <div><dt className="inline text-slate-500">Location: </dt><dd className="inline font-semibold text-slate-800">{issue.location_name || 'Not specified'}{issue.location_details ? ` · ${issue.location_details}` : ''}</dd></div>
            <div><dt className="inline text-slate-500">Priority: </dt><dd className="inline font-semibold capitalize text-slate-800">{issue.priority || 'medium'}</dd></div>
            <div><dt className="inline text-slate-500">Reported: </dt><dd className="inline text-slate-700">{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(issue.created_at))}</dd></div>
          </dl>
        </div>
      </div>

      <div className="grid gap-3 border-t border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-[minmax(160px,.55fr)_1fr_auto] sm:items-end sm:p-5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor={`admin-status-${issue.id}`}>Update status</label>
          <select id={`admin-status-${issue.id}`} className="field !rounded-xl !border-slate-300 !py-2.5" value={status} onChange={(event) => setStatus(event.target.value)} disabled={saving}>
            {STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor={`admin-response-${issue.id}`}>Message for the student (optional)</label>
          <input id={`admin-response-${issue.id}`} className="field !rounded-xl !border-slate-300 !py-2.5" maxLength={1000} value={response} onChange={(event) => setResponse(event.target.value)} placeholder="Share an update or explain the next step" disabled={saving} />
        </div>
        <div className="flex gap-2 sm:justify-end">
          <button type="button" className="btn !rounded-xl !bg-[#1d5e8d] !px-4 !py-2.5 !text-white hover:!bg-[#174b73]" onClick={save} disabled={!changed || saving}>
            {saving ? 'Saving…' : 'Save update'}
          </button>
          <button type="button" className="btn !rounded-xl !border-red-200 !bg-white !px-3 !py-2.5 !text-red-700 hover:!bg-red-50" onClick={() => onDelete(issue)} disabled={saving}>Delete</button>
        </div>
      </div>
    </article>
  )
}

export default function AdminDashboard({ issues, loading, loadError, isDemo, onRefresh, onStatus, onDelete, onBack }) {
  const [category, setCategory] = useState('all')
  const [location, setLocation] = useState('all')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [savingId, setSavingId] = useState(null)
  const locations = useMemo(() => [...new Set(issues.map((issue) => issue.location_name).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [issues])
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return issues.filter((issue) =>
      (category === 'all' || issue.category === category) &&
      (location === 'all' || issue.location_name === location) &&
      (status === 'all' || (issue.status === 'open' ? 'pending' : issue.status) === status) &&
      (!query || `${issue.title} ${issue.description} ${issue.tracking_id || ''} ${issue.location_name || ''}`.toLowerCase().includes(query))
    )
  }, [issues, category, location, status, search])

  const totals = useMemo(() => ({
    total: issues.length,
    pending: issues.filter((issue) => ['pending', 'open'].includes(issue.status)).length,
    inProgress: issues.filter((issue) => issue.status === 'in_progress').length,
    resolved: issues.filter((issue) => issue.status === 'resolved').length
  }), [issues])

  async function saveStatus(issue, nextStatus, response) {
    setSavingId(issue.id)
    try { await onStatus(issue, nextStatus, response) }
    finally { setSavingId(null) }
  }

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7f3] px-4 py-8 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <button type="button" className="mb-5 text-sm font-semibold text-[#42627e] underline underline-offset-4 hover:text-[#173f65]" onClick={onBack}>← Back to campus</button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#42627e]">Campus Pulse · Administration</p>
            <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Issue management</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Review student reports, check photo evidence, and share clear status updates with the campus community.</p>
          </div>
          <button type="button" className="btn !rounded-xl !border-slate-300 !bg-white !px-4 !py-2.5" onClick={onRefresh} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh reports'}</button>
        </div>

        {isDemo && <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Preview admin dashboard:</strong> updates are stored only in this browser. Configure Supabase and an administrator account to manage shared campus reports.</p>}

        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Report totals">
          {[
            ['Total reports', totals.total, 'text-slate-900'],
            ['Pending', totals.pending, 'text-blue-800'],
            ['In progress', totals.inProgress, 'text-amber-800'],
            ['Resolved', totals.resolved, 'text-green-800']
          ].map(([label, value, tone]) => (
            <article key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
              <p className={`mt-2 font-display text-3xl font-bold ${tone}`}>{value}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Filter reports">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="sr-only" htmlFor="admin-search">Search reports</label>
            <input id="admin-search" type="search" className="field !rounded-xl" placeholder="Search title, details, tracking ID" value={search} onChange={(event) => setSearch(event.target.value)} />
            <label className="sr-only" htmlFor="admin-category">Filter by category</label>
            <select id="admin-category" className="field !rounded-xl" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              {CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <label className="sr-only" htmlFor="admin-location">Filter by location</label>
            <select id="admin-location" className="field !rounded-xl" value={location} onChange={(event) => setLocation(event.target.value)}>
              <option value="all">All locations</option>
              {locations.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <label className="sr-only" htmlFor="admin-status">Filter by status</label>
            <select id="admin-status" className="field !rounded-xl" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              {STATUSES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </div>
          <p className="mt-3 text-xs text-slate-500" aria-live="polite">Showing {filtered.length} of {issues.length} reports</p>
        </section>

        {loadError && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Could not load reports: {loadError}</div>}
        {loading && <p className="mt-6 rounded-xl bg-white p-6 text-center text-sm text-slate-600">Loading campus reports…</p>}
        {!loading && !loadError && filtered.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <h2 className="font-semibold text-slate-800">{issues.length ? 'No reports match these filters' : 'No reports have been submitted yet'}</h2>
            <p className="mt-1 text-sm text-slate-600">{issues.length ? 'Clear or adjust the category, location, status, or search filters.' : 'Submitted campus reports will appear here for review.'}</p>
          </div>
        )}
        {!loading && !loadError && filtered.length > 0 && (
          <section className="mt-5 space-y-4" aria-label="Campus reports">
            {filtered.map((issue) => <ReportRow key={issue.id} issue={issue} onStatus={saveStatus} onDelete={onDelete} saving={savingId === issue.id} />)}
          </section>
        )}
      </div>
    </main>
  )
}
