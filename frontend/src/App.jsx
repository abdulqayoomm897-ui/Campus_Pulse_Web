import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './context/AuthContext'
import { listIssues, createIssue, updateStatus, deleteIssue, listMyUpvotes, setUpvote, subscribeIssues, downloadCsv, API_URL } from './lib/api'
import Header from './components/Header'
import FilterBar from './components/FilterBar'
import IssueCard from './components/IssueCard'
import MapView from './components/MapView'
import AuthModal from './components/AuthModal'
import PasswordResetPage from './components/PasswordResetPage'
import IssueForm from './components/IssueForm'
import TrackReportPage from './components/TrackReportPage'
import WelcomeGuide from './components/WelcomeGuide'
import AdminDashboard from './components/AdminDashboard'
import { CAMPUS_AREAS, CAMPUS_IMAGES, CAMPUS_VIDEO_URL, CAMPUS_CENTER, statusById } from './lib/constants'

export default function App() {
  const { user, isAdmin, isDemo, signOut, passwordRecovery, loading: authLoading } = useAuth()

  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [ups, setUps] = useState(new Set())
  const [filters, setFilters] = useState({ q: '', category: 'all', status: 'all', sort: 'new' })
  const [selectedId, setSelectedId] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [page, setPage] = useState('home') // home | report | track | admin
  const [trackingId, setTrackingId] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [passwordResetRequested, setPasswordResetRequested] = useState(
    () => new URLSearchParams(window.location.search).get('password-reset') === 'true'
  )
  const [afterAuthReport, setAfterAuthReport] = useState(false)
  const [tab, setTab] = useState('map') // mobile only: map | list
  const [selectedArea, setSelectedArea] = useState('All campus')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const [showWelcome, setShowWelcome] = useState(() => {
    try { return localStorage.getItem('campus-pulse-welcome-dismissed') !== 'true' } catch { return true }
  })

  const notify = useCallback((msg, kind = 'ok') => {
    setToast({ msg, kind })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 4500)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // ----- load + live updates -----
  const refresh = useCallback(async () => {
    try { setIssues(await listIssues()); setLoadError(''); return true }
    catch (e) { setLoadError(e.message); return false }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { refresh(); return subscribeIssues(refresh) }, [refresh])

  useEffect(() => {
    if (page === 'admin' && !isAdmin) {
      setPage('home')
      notify('Administrator access is required to open the issue dashboard.', 'err')
    }
  }, [page, isAdmin, notify])

  useEffect(() => {
    if (!user) { setUps(new Set()); return }
    listMyUpvotes(user.id).then((ids) => setUps(new Set(ids))).catch((error) => notify(`Could not load your saved votes: ${error.message}`, 'err'))
  }, [user, notify])

  // ----- derived -----
  const counts = useMemo(() => {
    const c = { pending: 0, open: 0, in_progress: 0, resolved: 0, rejected: 0 }
    issues.forEach((i) => {
      const status = i.status === 'open' ? 'pending' : i.status
      c[status] = (c[status] || 0) + 1
      if (status === 'pending') c.open = c.pending
    })
    return c
  }, [issues])

  const visible = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    const list = issues.filter((i) =>
      (filters.category === 'all' || i.category === filters.category) &&
      (filters.status === 'all' || i.status === filters.status) &&
      (!q || i.title.toLowerCase().includes(q) || (i.description || '').toLowerCase().includes(q) || (i.location_name || '').toLowerCase().includes(q))
    )
    if (filters.sort === 'votes') list.sort((a, b) => b.upvote_count - a.upvote_count)
    return list
  }, [issues, filters])

  // ----- actions -----
  function startReport() {
    if (!user) { setAfterAuthReport(true); setAuthOpen(true); return }
    setPage('report')
  }

  function onAuthDone() {
    setAuthOpen(false)
    notify('You’re signed in. You can now report and support campus issues.')
    if (afterAuthReport) { setAfterAuthReport(false); setPage('report') }
  }

  function cancelReport() { setPage('home') }

  function dismissWelcome() {
    setShowWelcome(false)
    try { localStorage.setItem('campus-pulse-welcome-dismissed', 'true') } catch {}
  }

  function openWelcome() {
    setPage('home')
    setShowWelcome(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSignOut() {
    try {
      await signOut()
      notify('You’re signed out. You can still browse campus reports.')
    } catch (error) {
      notify(`Could not sign out: ${error.message}`, 'err')
    }
  }

  async function handleExport() {
    try {
      await downloadCsv()
      notify('Campus reports downloaded as a CSV file.')
    } catch (error) {
      notify(error.message, 'err')
    }
  }

  async function submitReport(data) {
    const issue = await createIssue(user, data)
    await refresh()
    setSelectedId(issue.id)
    if (Number.isFinite(issue.lat) && Number.isFinite(issue.lng)) setFlyTarget({ lat: issue.lat, lng: issue.lng })
    setTrackingId(issue.tracking_id)
    setPage('track')
    notify('Your campus report was submitted.')
  }

  async function toggleUpvote(issue) {
    if (!user) { setAuthOpen(true); return }
    const on = !ups.has(issue.id)
    setUps((prev) => { const n = new Set(prev); on ? n.add(issue.id) : n.delete(issue.id); return n })
    setIssues((prev) => prev.map((i) => (i.id === issue.id ? { ...i, upvote_count: Math.max(0, i.upvote_count + (on ? 1 : -1)) } : i)))
    try {
      await setUpvote(user, issue.id, on)
      notify(on ? 'Your support was added to this report.' : 'Your support was removed from this report.')
    }
    catch (e) { notify(e.message, 'err'); refresh(); listMyUpvotes(user.id).then((ids) => setUps(new Set(ids))) }
  }

  async function changeStatus(issue, status, adminResponse = '') {
    try {
      await updateStatus(issue.id, status, adminResponse)
      await refresh()
      notify(`Report updated to ${statusById(status).label}. The student can now see this update.`)
      return true
    }
    catch (e) { notify(e.message, 'err'); return false }
  }

  async function removeIssue(issue) {
    if (!window.confirm(`Delete "${issue.title}"? This cannot be undone.`)) return
    try { await deleteIssue(issue.id); setSelectedId(null); await refresh(); notify('Report deleted from the campus board.'); return true }
    catch (e) { notify(e.message, 'err'); return false }
  }

  function select(id) {
    setSelectedArea('All campus')
    setSelectedId(id)
    const i = issues.find((x) => x.id === id)
    if (i && Number.isFinite(i.lat) && Number.isFinite(i.lng)) setFlyTarget({ lat: i.lat, lng: i.lng })
  }

  function openTracker(id = '') {
    setTrackingId(id)
    setPage('track')
  }

  useEffect(() => {
    function handleShortcut(event) {
      if (authOpen || page !== 'home') return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target
      if (target instanceof HTMLElement && (
        target.isContentEditable ||
        target.matches('input, textarea, select, button, a')
      )) return

      const key = event.key.toLowerCase()
      if (key === 'r') {
        event.preventDefault()
        startReport()
      } else if (key === 't') {
        event.preventDefault()
        openTracker()
      } else if (key === '/') {
        const search = document.querySelector('[aria-label="Search issues"]')
        if (search instanceof HTMLInputElement) {
          event.preventDefault()
          if (!search.getClientRects().length) setTab('list')
          requestAnimationFrame(() => search.focus())
        }
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [authOpen, page, tab, user])

  async function refreshAdminReports() {
    setLoading(true)
    if (await refresh()) notify('Campus reports refreshed.')
  }

  function exploreBoard() {
    document.getElementById('campus-board')?.scrollIntoView({ behavior: 'smooth' })
  }

  const canManage = () => isAdmin

  if (authLoading) return <div className="grid h-full place-items-center text-sm">Loading…</div>

  if (passwordRecovery || passwordResetRequested) {
    function leavePasswordReset() {
      const url = new URL(window.location.href)
      url.searchParams.delete('password-reset')
      url.hash = ''
      window.history.replaceState({}, '', `${url.pathname}${url.search}`)
      setPasswordResetRequested(false)
    }

    return (
      <PasswordResetPage
        recoveryReady={passwordRecovery}
        onBack={leavePasswordReset}
        onComplete={() => {
          leavePasswordReset()
          notify('Your password has been updated. You can now sign in with the new password.')
        }}
      />
    )
  }

  return (
    <div className="min-h-full bg-[#f5f7f3]">
      <Header
        counts={counts} user={user} isAdmin={isAdmin} isDemo={isDemo}
        onReport={startReport} onTrack={() => openTracker()} onSignIn={() => setAuthOpen(true)} onSignOut={handleSignOut}
        canExport={Boolean(API_URL)} onExport={handleExport} onHelp={page === 'report' || page === 'admin' ? undefined : openWelcome}
        onAdmin={() => setPage('admin')}
      />

      {page === 'report' && <IssueForm onCancel={cancelReport} onSubmit={submitReport} isDemo={isDemo} />}
      {page === 'track' && <TrackReportPage key={trackingId} initialTrackingId={trackingId} onBack={() => setPage('home')} isDemo={isDemo} />}
      {page === 'admin' && isAdmin && <AdminDashboard issues={issues} loading={loading} loadError={loadError} isDemo={isDemo}
        onRefresh={refreshAdminReports} onStatus={changeStatus} onDelete={removeIssue} onBack={() => setPage('home')} />}

      {page === 'home' && <>
      {showWelcome && <WelcomeGuide onReport={startReport} onTrack={() => openTracker()} onExplore={exploreBoard} onDismiss={dismissWelcome} />}
      <main>
        <section className="relative isolate overflow-hidden bg-[#10231f] text-white">
          <div className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url("${CAMPUS_IMAGES.gate}")` }} />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#10231f]/95 via-[#10231f]/75 to-[#10231f]/30" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#10231f]/50 via-transparent to-black/10" />
          <div className="mx-auto grid min-h-[430px] max-w-[1440px] items-center gap-8 px-5 py-12 sm:px-8 lg:min-h-[500px] lg:grid-cols-[1.1fr_.9fr] lg:px-12 lg:py-16">
            <div className="max-w-2xl animate-rise">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium tracking-wide text-white/90 backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#d8f36a]" />
                COMSATS UNIVERSITY · LAHORE CAMPUS
              </span>
              <h2 className="mt-6 max-w-2xl font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                A better campus <span className="text-[#d8f36a]">starts with us.</span>
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/80 sm:text-lg">
                Spot something that needs attention? Pin it, tell us where, and help your campus community get it sorted.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button className="btn !rounded-full !bg-[#d8f36a] !px-6 !py-3 !text-sm !text-[#142621] shadow-lg shadow-black/20 hover:!bg-[#e6ff83]" onClick={startReport}>
                  Report a campus problem <span aria-hidden="true">→</span>
                </button>
                <button className="btn !rounded-full !border-white/30 !bg-white/10 !px-5 !py-3 !text-white backdrop-blur hover:!bg-white/20" onClick={exploreBoard}>
                  Explore the campus map
                </button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/75">
                <span className="inline-flex items-center gap-2"><span className="text-[#d8f36a]">●</span> Student-powered</span>
                <span className="inline-flex items-center gap-2"><span className="text-[#d8f36a]">●</span> Location-based</span>
                <span className="inline-flex items-center gap-2"><span className="text-[#d8f36a]">●</span> Progress you can follow</span>
              </div>
            </div>

            <div className="relative hidden min-h-[360px] items-end justify-end lg:flex">
              <div className="absolute right-0 top-0 h-[290px] w-[66%] overflow-hidden rounded-[2rem] border border-white/30 shadow-2xl shadow-black/30">
                <img src={CAMPUS_IMAGES.campus} alt="Campus life at COMSATS Lahore" className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <span className="absolute bottom-4 left-5 text-xs font-medium tracking-wide text-white/90">LIFE AT CUI LAHORE</span>
              </div>
              <div className="absolute bottom-2 left-0 h-[230px] w-[55%] overflow-hidden rounded-[1.75rem] border-4 border-[#10231f] shadow-2xl shadow-black/35">
                <img src={CAMPUS_IMAGES.gate} alt="Main gate of COMSATS Lahore Campus" className="h-full w-full object-cover object-center" />
              </div>
              <div className="absolute bottom-8 right-[55%] rounded-2xl border border-white/20 bg-white/95 p-4 text-[#142621] shadow-xl backdrop-blur">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#617164]">Our campus. Our voice.</p>
                <p className="mt-1 font-display text-sm font-bold">Small reports.<br />Meaningful change.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto -mt-7 grid max-w-[1320px] grid-cols-2 gap-3 px-4 sm:grid-cols-4 sm:px-6 lg:gap-4 lg:px-8" aria-label="Campus issue status">
          {[
            { label: 'Community reports', value: issues.length, icon: '◉', tone: 'text-[#264c3c]' },
            { label: 'Need attention', value: counts.open, icon: '⌁', tone: 'text-[#ca6d37]' },
            { label: 'Being worked on', value: counts.in_progress, icon: '↗', tone: 'text-[#b18a22]' },
            { label: 'Resolved together', value: counts.resolved, icon: '✓', tone: 'text-[#4c8b59]' }
          ].map((stat, index) => (
            <article key={stat.label} className="animate-rise rounded-2xl border border-[#e6ebe2] bg-white p-4 shadow-lg shadow-[#19372b]/[.06] sm:p-5" style={{ animationDelay: `${index * 80}ms` }}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500 sm:text-sm">{stat.label}</p>
                <span className={`text-lg ${stat.tone}`} aria-hidden="true">{stat.icon}</span>
              </div>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[#18362b]">{stat.value}</p>
            </article>
          ))}
        </section>

        <section className="mx-auto max-w-[1320px] px-4 pt-14 sm:px-6 lg:px-8" aria-labelledby="campus-video-title">
          <div className="grid overflow-hidden rounded-[1.75rem] bg-[#10231f] shadow-xl shadow-[#19372b]/10 lg:grid-cols-[1.2fr_.8fr]">
            <div className="aspect-video bg-black">
              <video
                className="h-full w-full object-cover"
                controls
                playsInline
                preload="none"
                poster={CAMPUS_IMAGES.campus}
                aria-label="Official COMSATS Lahore Campus video"
              >
                <source src={CAMPUS_VIDEO_URL} type="video/mp4" />
                Your browser does not support HTML video. Open the official COMSATS Lahore campus site to watch.
              </video>
            </div>
            <div className="flex flex-col justify-center p-7 text-white sm:p-9 lg:p-11">
              <span className="text-xs font-bold uppercase tracking-[.2em] text-[#d8f36a]">Get to know your campus</span>
              <h2 id="campus-video-title" className="mt-3 font-display text-2xl font-bold leading-tight sm:text-3xl">The place we share is worth looking after.</h2>
              <p className="mt-4 text-sm leading-6 text-white/70">Take a look around COMSATS Lahore, then help make everyday campus life safer, easier, and more welcoming for everyone.</p>
              <a href="https://lahore.comsats.edu.pk/" target="_blank" rel="noreferrer" className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#d8f36a] underline decoration-white/30 underline-offset-4 hover:text-white">
                Video hosted by COMSATS Lahore ↗
              </a>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-4 pb-14 pt-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#577663]">Find your place</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#18362b] sm:text-3xl">What’s happening around campus?</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Choose a familiar campus spot to see reports nearby, or browse the whole map.</p>
            </div>
            <a href="https://lahore.comsats.edu.pk/" target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#385f49] underline decoration-[#b6cba7] underline-offset-4 hover:text-[#18362b]">About COMSATS Lahore ↗</a>
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-2" aria-label="Filter reports by campus area">
            <button type="button" onClick={() => { setSelectedArea('All campus'); setFilters((prev) => ({ ...prev, q: '' })); setFlyTarget({ lat: CAMPUS_CENTER[0], lng: CAMPUS_CENTER[1] }) }}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all ${selectedArea === 'All campus' ? 'border-[#18362b] bg-[#18362b] text-white shadow-md' : 'border-[#dfe6dc] bg-white text-[#526458] hover:border-[#94ab8e]'}`}>
              All campus
            </button>
            {CAMPUS_AREAS.map((area) => (
              <button type="button" key={area.name} onClick={() => { setSelectedArea(area.name); setFilters((prev) => ({ ...prev, q: area.name })); setFlyTarget({ lat: area.coords[0], lng: area.coords[1] }) }}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-all hover:-translate-y-0.5 ${selectedArea === area.name ? 'border-[#c9df71] bg-[#e6f4bd] text-[#18362b] shadow-md' : 'border-[#dfe6dc] bg-white text-[#526458] hover:border-[#94ab8e]'}`}>
                <span className="text-[#64815f]" aria-hidden="true">{area.icon}</span>{area.name}
              </button>
            ))}
          </div>

          <div id="campus-board" className="mt-7 scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-[#e2e8de] bg-white shadow-xl shadow-[#19372b]/[.08]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8ede6] px-4 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e9f2d8] text-[#426744]" aria-hidden="true">⌖</span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#18362b]">Live campus issue board</h3>
                  <p className="text-xs text-slate-500">{selectedArea === 'All campus' ? 'COMSATS Lahore and nearby campus areas' : `Showing reports near ${selectedArea}`}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#eff5e9] px-3 py-1.5 text-xs font-semibold text-[#3e7046]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#5b9e57]" /> Updates as reports come in
              </span>
              <div className="grid w-full grid-cols-2 rounded-xl bg-[#f0f3ee] p-1 lg:hidden" role="tablist" aria-label="Campus board view">
                {['map', 'list'].map((view) => (
                  <button key={view} type="button" role="tab" aria-selected={tab === view} onClick={() => setTab(view)}
                    className={`rounded-lg py-2 text-sm font-semibold capitalize transition-colors ${tab === view ? 'bg-white text-[#18362b] shadow-sm' : 'text-slate-500'}`}>
                    {view === 'map' ? 'Campus map' : `Reports (${visible.length})`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid min-h-[700px] lg:grid-cols-[390px_1fr]">
              <aside className={`min-h-[560px] flex-col border-b border-[#e8ede6] lg:border-b-0 lg:border-r ${tab === 'list' ? 'flex' : 'hidden'} lg:flex`}>
                <FilterBar filters={filters} onChange={setFilters} shown={visible.length} total={issues.length} />
                  <div className="min-h-0 flex-1 overflow-y-auto p-3">
                    {loading && <p className="p-4 text-center text-sm text-slate-600">Loading reports…</p>}
                    {loadError && (
                      <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                        Could not load reports: {loadError}
                        <button className="ml-2 font-semibold underline" onClick={refresh}>Try again</button>
                      </div>
                    )}
                    {!loading && !loadError && visible.length === 0 && (
                      <div className="rounded-xl border border-dashed border-[#d6e0d1] bg-[#f9fbf7] p-6 text-center text-sm">
                        <p className="font-semibold text-[#18362b]">{issues.length ? 'No reports found for this view.' : 'No campus reports yet.'}</p>
                        <p className="mt-1 text-slate-600">{issues.length ? 'Try another campus area or clear your search.' : 'Be the first to flag something that could make campus life better.'}</p>
                        {!issues.length && <button className="btn btn-primary mt-3" onClick={startReport}>Report a problem</button>}
                      </div>
                    )}
                    <ul className="space-y-2">
                      {visible.map((i) => (
                        <IssueCard key={i.id} issue={i} selected={i.id === selectedId} upvoted={ups.has(i.id)}
                          canManage={canManage(i)} onSelect={select} onUpvote={toggleUpvote} onStatus={changeStatus} onDelete={removeIssue} onTrack={openTracker} />
                      ))}
                    </ul>
                  </div>
                </aside>

        <section className={`relative h-[620px] bg-[#e8eee8] lg:h-[700px] ${tab === 'map' ? 'block' : 'hidden'} lg:block`}>
          <MapView issues={visible} selectedId={selectedId} onSelect={(id) => { select(id) }}
            pickMode={false} draftPin={null} onPick={() => {}} flyTarget={flyTarget} tab={tab} />
        </section>
          </div>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">Map data © OpenStreetMap contributors · Only reports with an optional precise pin appear as markers; every report remains available in the list.</p>
        </section>
      </main>

      <footer className="border-t border-[#e2e8de] bg-white px-5 py-6 text-center text-xs text-slate-500">
        <p className="font-semibold text-[#355441]">Made for the COMSATS Lahore community</p>
        <p className="mt-1">A student-led way to make everyday campus life safer, easier, and more accessible.</p>
      </footer>
      </>}

      {authOpen && <AuthModal onClose={() => { setAuthOpen(false); setAfterAuthReport(false) }} onDone={onAuthDone} />}

      {toast && (
        <div role={toast.kind === 'err' ? 'alert' : 'status'} aria-live={toast.kind === 'err' ? 'assertive' : 'polite'} aria-atomic="true"
          className={`fixed bottom-4 left-1/2 z-[3000] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl ${toast.kind === 'err' ? 'bg-red-700' : 'bg-[#18362b]'}`}>
          <span aria-hidden="true">{toast.kind === 'err' ? '!' : '✓'}</span>
          <span>{toast.msg}</span>
          <button type="button" className="ml-1 rounded px-1 text-white/80 hover:bg-white/10 hover:text-white" aria-label="Dismiss notification" onClick={() => { clearTimeout(toastTimer.current); setToast(null) }}>×</button>
        </div>
      )}
    </div>
  )
}
