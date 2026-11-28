# backend/

Small **optional** Express API. The core user journey (sign in, report, upvote) talks to
Supabase directly from the frontend, so the app works even if this server is offline.
This API adds the things that should never run in the browser:

| Endpoint | Auth | What it does |
|---|---|---|
| `GET /api/health` | none | liveness check |
| `GET /api/stats` | none | counts by status/category, resolution rate |
| `PATCH /api/issues/:id/status` | admin | change status |
| `DELETE /api/issues/:id` | admin | remove spam |
| `GET /api/issues/export.csv` | admin | download all issues as CSV |

Admin endpoints verify the caller's Supabase access token and check `profiles.role = 'admin'`.

## Run locally
```bash
cd backend
# Copy .env.example to .env and fill in SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
npm install
npm test                 # unit and HTTP tests; does not need Supabase credentials
npm run dev              # http://localhost:4000/api/health
```

The browser app connects directly to Supabase for student reports; create `frontend/.env.local` from
`frontend/.env.example` with the project URL and anon/publishable key. Run the database schema (new
project) or campus-report migration (existing project) from the repository's `database/` folder.
The optional admin API needs its own `backend/.env` with the service-role key. Keep both local env
files private and never put a service-role key in the frontend.

## Deploy (free): Render
New Web Service, root directory `backend`, build `npm install`, start `npm start`,
add the three env vars from `.env.example`.
