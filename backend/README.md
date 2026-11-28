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
cp .env.example .env     # fill in SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
npm install
npm run dev              # http://localhost:4000/api/health
```

## Deploy (free): Render
New Web Service, root directory `backend`, build `npm install`, start `npm start`,
add the three env vars from `.env.example`.
