import { useEffect, useState } from 'react'
import { catById, statusById, STATUSES, timeAgo } from '../lib/constants'

export default function IssueCard({ issue, selected, upvoted, canManage, onSelect, onUpvote, onStatus, onDelete, onTrack }) {
  const [adminResponse, setAdminResponse] = useState(issue.admin_response || '')
  const cat = catById(issue.category)
  const st = statusById(issue.status)
  useEffect(() => setAdminResponse(issue.admin_response || ''), [issue.admin_response])
  return (
    <li>
      <article
        onClick={() => onSelect(issue.id)}
        className={`cursor-pointer border-l-4 bg-white p-3 shadow-sm transition-shadow hover:shadow ${selected ? 'ring-2 ring-signal' : ''}`}
        style={{ borderLeftColor: cat.color }}
      >
        <div className="flex gap-3">
          <button
            type="button"
            aria-pressed={upvoted}
            aria-label={`${upvoted ? 'Remove upvote from' : 'Upvote'} ${issue.title}`}
            onClick={(e) => { e.stopPropagation(); onUpvote(issue) }}
            className={`flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-md border text-xs font-semibold transition-colors ${
              upvoted ? 'border-signal bg-signal text-navy-900' : 'border-navy-100 bg-mist text-navy-900 hover:border-signal'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4 3 15h6v5h6v-5h6L12 4Z" /></svg>
            <span className="text-sm">{issue.upvote_count}</span>
          </button>

          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[15px] font-semibold leading-snug">{issue.title}</h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {cat.label} · {timeAgo(issue.created_at)} · {issue.reporter_name}
            </p>
            {issue.location_name && (
              <p className="mt-1 text-xs font-medium text-navy-700">Near {issue.location_name}</p>
            )}
            {issue.tracking_id && <p className="mt-1 font-mono text-[11px] text-slate-500">{issue.tracking_id}</p>}
            <span className={`mt-1.5 inline-block rounded px-2 py-0.5 text-xs font-medium ${st.tone}`}>{st.label}</span>
          </div>
        </div>

        {selected && (
          <div className="mt-3 space-y-3 border-t border-navy-100 pt-3" onClick={(e) => e.stopPropagation()}>
            {issue.description && <p className="text-sm leading-relaxed">{issue.description}</p>}
            {issue.location_details && <p className="text-sm text-slate-600">More location detail: {issue.location_details}</p>}
            {issue.admin_response && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900"><strong>Campus team:</strong> {issue.admin_response}</p>}
            {issue.image_url && (
              <img src={issue.image_url} alt={`Photo of: ${issue.title}`} className="max-h-56 w-full rounded object-cover" loading="lazy" />
            )}
            {canManage && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-semibold" htmlFor={`st-${issue.id}`}>Status</label>
                <select id={`st-${issue.id}`} className="field !w-auto !py-1" value={issue.status === 'open' ? 'pending' : issue.status} onChange={(e) => onStatus(issue, e.target.value, adminResponse)}>
                  {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <label className="sr-only" htmlFor={`resp-${issue.id}`}>Campus team response</label>
                <input id={`resp-${issue.id}`} className="field min-w-48 !w-auto !py-1" maxLength={1000} value={adminResponse} onChange={(event) => setAdminResponse(event.target.value)} placeholder="Optional response" />
                <button className="btn btn-ghost !py-1" onClick={() => onStatus(issue, issue.status === 'open' ? 'pending' : issue.status, adminResponse)}>Save response</button>
                <button className="btn btn-ghost !py-1 text-red-700" onClick={() => onDelete(issue)}>Delete</button>
              </div>
            )}
            {onTrack && <button type="button" className="btn !rounded-lg !border-blue-200 !bg-white !text-[#1f5f8e] hover:!bg-blue-50" onClick={() => onTrack(issue.tracking_id)}>View tracking updates</button>}
          </div>
        )}
      </article>
    </li>
  )
}
