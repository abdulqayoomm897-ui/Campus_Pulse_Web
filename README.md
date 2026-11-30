# Campus Pulse · COMSATS Lahore

> **Hackathon:** GDG on Campus COMSATS Lahore, *Problem to Product 2026*  
> **Theme:** 01, Smart Society & Civic Innovation  
> **Live demo:** Not deployed yet &nbsp;|&nbsp; **Local demo accounts:** student `demo@campus.test` / `demo1234`; administrator `admin@campus.test` / `admin1234`

A live, map-based civic reporting tool where students and residents report campus or neighborhood problems
(electricity, water, cleanliness, classroom equipment, security, Wi-Fi), see what others already reported,
and follow the report from Pending to In Progress, Resolved, or Rejected.

## The problem
On campus, issues are reported by word of mouth or a WhatsApp group message that scrolls away.
Nobody knows if a problem has already been reported, who else is affected, or whether it was ever fixed.
Facilities staff get duplicate complaints with vague locations like "near Block B".

**Who faces it:** students, especially those walking at night, using wheelchairs, or commuting by bike.

## Validation
**Classmate feedback: pending.** Replace these prompts with real responses before submission; do not invent quotes or counts.
- Number of classmates asked: [add actual number]
- Feedback quote (with permission): [add actual quote]
- Most-mentioned campus issues: [add actual answers and counts, if collected]
- Testing date/method: [add actual details]

No classmate feedback or survey results are claimed here yet.

## Core user flow
Sign in → **Report an issue** → choose a campus area and category → describe the problem and optionally add a photo or precise location → **Submit** → receive a tracking ID → follow status updates and see pinned reports on the live campus map.

## Features
- Interactive OpenStreetMap with status-coloured pins for reports that include a precise location
- Guided report form with campus location, category, priority, optional photo evidence and consent-based location
- Database-generated tracking IDs and a status timeline with campus team responses
- Admin-only issue management dashboard with report totals, category/location/status filters, photo evidence, and response/status controls
- First-visit “How it works” guide, plus clear success/error feedback for important actions
- Upvotes (one per person), search, category and status filters, sort by votes
- Live updates across users (Supabase Realtime)
- Admin-managed status and responses, student report tracking, admin delete and CSV export (backend API)
- Mobile-first layout, keyboard accessible, no API keys needed for the map
- **Demo mode:** runs with zero setup (data stays in this browser and is not submitted to COMSATS) if Supabase keys are absent

## Tech stack
| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Leaflet + OpenStreetMap |
| Database / Auth / Storage / Realtime | Supabase (Postgres + Row Level Security) |
| Backend (admin API) | Node.js, Express, Supabase service role |
| Hosting | Vercel (frontend), Render (backend), Supabase cloud |

## Folder structure
```
campus-issue-reporter/
├── frontend/            React app (the product judges use)
│   └── src/
│       ├── components/  MapView, IssueCard, IssueForm, AuthModal, FilterBar, Header
│       ├── context/     AuthContext (Supabase auth or demo auth)
│       └── lib/         api.js (data layer), supabase.js, constants.js, image.js, seed.js
├── database/            schema.sql, migrations/, seed.sql
├── backend/             Express admin/stats API (optional, deploys separately)
└── docs/SETUP.md        step-by-step Supabase + deployment guide
```

## Run locally
```bash
cd frontend
npm install
npm run dev          # http://localhost:5173 (demo mode until you add .env)
```
In local demo mode, choose **Student** or **Administrator** in the sign-in dialog; it shows and prefills that role's credentials. Demo reports and administrator actions are stored only in that browser. These credentials do not authenticate against a deployed Supabase project. For judge accounts on the live site, create separate student and administrator users in Supabase and assign `role = 'admin'` to the administrator profile as described in [docs/SETUP.md](docs/SETUP.md).
To connect the real database, create `frontend/.env.local` from `frontend/.env.example`, set
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and publishable/anon key, then
restart Vite. For an existing Supabase database, run
`database/migrations/20261129_campus_issue_reporting.sql` in the SQL Editor before testing reports.
Never put the Supabase Secret/service-role key in the frontend. Follow **docs/SETUP.md** for details.

## Security notes
- Only the Supabase **anon** key is used in the frontend; Row Level Security protects all data.
- The **service role** key lives only in `backend/.env` (git-ignored).
- Users cannot supply tracking IDs, owners, statuses, or vote totals on report creation (database defaults, RLS and column grants).
- Public map/report details and uploaded report photos are visible to the campus community; do not include sensitive personal information.

## Limitations / next steps
Push notifications when status changes, duplicate detection by distance, a facilities-team dashboard.
