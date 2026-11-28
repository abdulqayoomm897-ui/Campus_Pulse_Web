import { STATUSES } from '../lib/constants'

export default function Header({ counts, user, isAdmin, isDemo, onReport, onTrack, onSignIn, onSignOut, onExport, canExport, onHelp, onAdmin }) {
  return (
    <header className="sticky top-0 z-[1200] border-b border-white/10 bg-[#10231f]/95 text-white shadow-lg shadow-black/5 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d8f36a] text-[#142621] shadow-md shadow-black/10" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s7-5.3 7-12a7 7 0 1 0-14 0c0 6.7 7 12 7 12Z" /><circle cx="12" cy="9" r="2.3" /><path d="M4.5 21h15" /></svg>
        </div>
        <div className="min-w-0 leading-tight">
          <h1 className="truncate font-display text-base font-bold tracking-tight sm:text-lg">
            <span className="sm:hidden">Campus Pulse</span>
            <span className="hidden sm:inline">CUI Lahore · Campus Pulse</span>
          </h1>
          <p className="hidden truncate text-[11px] tracking-wide text-white/60 sm:block">A student-powered campus, made better together</p>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {onHelp && (
            <button className="btn !rounded-full !bg-white/10 !px-2 !py-2 !text-white hover:!bg-white/20 sm:!px-3" onClick={onHelp} aria-label="How to use Campus Pulse" title="How to use Campus Pulse">
              <span className="sm:hidden">?</span><span className="hidden sm:inline">How it works</span>
            </button>
          )}
          {isDemo && (
            <span className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] text-white/75 md:inline" title="Reports are saved in this browser in demo mode">
              Preview mode
            </span>
          )}
          {canExport && isAdmin && (
            <button className="btn hidden !border-white/20 !bg-white/5 !py-2 !text-white hover:!bg-white/10 md:inline-flex" onClick={onExport}>Export reports</button>
          )}
          {isAdmin && (
            <button className="btn inline-flex !rounded-full !bg-white/10 !px-2 !py-2 !text-white hover:!bg-white/20 sm:!px-3" onClick={onAdmin} aria-label="Admin dashboard">
              <span className="sm:hidden">Admin</span><span className="hidden sm:inline">Admin dashboard</span>
            </button>
          )}
          <button className="btn hidden !rounded-full !bg-white/10 !px-3 !py-2 !text-white hover:!bg-white/20 sm:inline-flex" onClick={onTrack}>Track report</button>
          <button className="btn !rounded-full !bg-[#d8f36a] !px-4 !py-2 !text-[#142621] hover:!bg-[#e6ff83]" onClick={onReport}>
            <span aria-hidden="true">＋</span><span className="hidden sm:inline">Report a problem</span><span className="sm:hidden">Report</span>
          </button>
          {user ? (
            <button className="btn !rounded-full !bg-white/10 !px-3 !py-2 text-white hover:!bg-white/20" onClick={onSignOut} title={user.email}>
              Sign out
            </button>
          ) : (
            <button className="btn !rounded-full !bg-white/10 !px-3 !py-2 text-white hover:!bg-white/20" onClick={onSignIn}>Sign in</button>
          )}
        </div>
      </div>
      <p className="sr-only">{STATUSES.map((s) => `${counts[s.id]} ${s.label.toLowerCase()}`).join(', ')}</p>
    </header>
  )
}
