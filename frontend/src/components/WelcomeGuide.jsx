export default function WelcomeGuide({ onReport, onTrack, onExplore, onDismiss }) {
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-5 sm:px-6 lg:px-8" aria-labelledby="welcome-guide-title">
      <div className="rounded-2xl border border-[#dfe8d4] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#577663]">New to Campus Pulse?</p>
            <h2 id="welcome-guide-title" className="mt-1 font-display text-xl font-bold text-[#18362b]">Here’s how to get help for a campus problem</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">You don’t need to know technical terms. Just tell us what happened and choose a familiar campus place.</p>
          </div>
          <button type="button" className="self-start text-sm font-semibold text-slate-500 underline underline-offset-4 hover:text-[#18362b]" onClick={onDismiss}>
            Got it, hide this guide
          </button>
        </div>

        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          <li className="rounded-xl bg-[#f7faf4] p-4">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e6f4bd] text-sm font-bold text-[#18362b]">1</span>
            <h3 className="mt-3 text-sm font-bold text-[#18362b]">Tell us what needs attention</h3>
            <p className="mt-1 text-sm leading-5 text-slate-600">Sign in, describe the issue, choose its type and campus area. A photo is optional.</p>
          </li>
          <li className="rounded-xl bg-[#f7faf4] p-4">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e6f4bd] text-sm font-bold text-[#18362b]">2</span>
            <h3 className="mt-3 text-sm font-bold text-[#18362b]">Keep your tracking ID</h3>
            <p className="mt-1 text-sm leading-5 text-slate-600">After submitting, save the ID shown on screen. Use it any time to check progress.</p>
          </li>
          <li className="rounded-xl bg-[#f7faf4] p-4">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e6f4bd] text-sm font-bold text-[#18362b]">3</span>
            <h3 className="mt-3 text-sm font-bold text-[#18362b]">Follow campus updates</h3>
            <p className="mt-1 text-sm leading-5 text-slate-600">Check the issue board to see campus reports and updates from the campus team.</p>
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn !rounded-full !bg-[#18362b] !px-5 !py-2.5 !text-white hover:!bg-[#294b3b]" onClick={onReport}>Start a report</button>
          <button type="button" className="btn !rounded-full !border-[#dfe6dc] !bg-white !px-5 !py-2.5 !text-[#385f49]" onClick={onTrack}>I have a tracking ID</button>
          <button type="button" className="btn !rounded-full !border-[#dfe6dc] !bg-white !px-5 !py-2.5 !text-[#385f49]" onClick={onExplore}>Explore the campus board</button>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Keyboard shortcuts: <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-slate-700">R</kbd> report
          {' · '}<kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-slate-700">T</kbd> track
          {' · '}<kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-slate-700">/</kbd> search
        </p>
      </div>
    </section>
  )
}
