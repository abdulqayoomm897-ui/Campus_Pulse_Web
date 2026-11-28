import { CATEGORIES, STATUSES } from '../lib/constants'

export default function FilterBar({ filters, onChange, shown, total }) {
  const set = (patch) => onChange({ ...filters, ...patch })
  return (
    <div className="space-y-2 border-b border-navy-100 bg-white p-3">
      <input
        className="field"
        type="search"
        placeholder="Search issues · press /"
        aria-label="Search issues"
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-2">
        <select className="field" aria-label="Filter by category" value={filters.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select className="field" aria-label="Filter by status" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span>Showing {shown} of {total}</span>
        <select className="rounded border border-navy-100 bg-white px-1 py-0.5" aria-label="Sort issues" value={filters.sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="new">Newest first</option>
          <option value="votes">Most upvoted</option>
        </select>
      </div>
    </div>
  )
}
