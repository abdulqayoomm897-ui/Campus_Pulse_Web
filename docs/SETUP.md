# Setup guide: connect Supabase, then deploy

## 1. Create the Supabase project (3 min)
1. Go to https://supabase.com, sign in with GitHub, click **New project**.
2. Name it `campus-issue-reporter`, set a database password, pick the nearest region, **Create**.

## 2. Create or update the database (1 min)
1. Left menu: **SQL Editor, New query**.
2. For a new project, paste all of `database/schema.sql` and click **Run**.
   For an existing project, run `database/migrations/20261129_campus_issue_reporting.sql`.
3. Check **Table Editor** for `profiles`, `issues`, `upvotes`, and `issue_status_history`. Check **Storage** for `issue-photos`.
4. The migration preserves existing reports, changes `open` to `pending`, and maps legacy categories to the new campus categories.

## 3. Auth settings (2 min)
**Authentication, Providers, Email:** keep Email enabled.
For hackathon speed, turn **off** "Confirm email" so new users can sign in immediately.
(Authentication, Sign In / Providers, Email, disable *Confirm email*.)

Optional Google login: Authentication, Providers, Google, add a Client ID and Secret from Google Cloud Console.
Add your local app URL and deployed Vercel URL under **Authentication, URL Configuration → Redirect URLs** (for example `http://localhost:5173/**` and `https://your-app.vercel.app/**`). Password-reset emails return to the same app URL, so this allowlist is required.

## 4. Connect the frontend (2 min)
Project **Settings, API**: copy **Project URL** and the **anon public** key.
```bash
cd frontend
cp .env.example .env
```
Edit `.env`:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```
Run `npm run dev`. The app uses Supabase when both values are configured; otherwise it runs in browser-local preview mode. Never put a service-role key in the frontend.

## 5. Test the full flow
1. Sign up and confirm your email if the project requires it. If you forget the password, choose **Forgot password?** on the sign-in form, request a reset email, and open the newest reset link on the same allowed app URL.
2. Choose **Report a problem**, enter a title and description, choose a category and campus area, optionally add a JPG/PNG/WebP photo (up to 5 MB) or share your current location, and submit.
3. Copy the generated `CUI-XXXXXXXXXXXXXXXX` tracking ID. Open **Track report** and look it up.
4. Reports with a voluntarily shared precise location appear as map markers. Reports without coordinates remain visible in the report list and tracker; the app does not invent map coordinates.
5. To verify status updates, promote an administrator account using the SQL below, then change the status or response from the issue card.

## 6. Add demo data and a demo account (for judges)
1. In local preview mode (no Supabase environment variables), choose **Student** or **Administrator** in the sign-in form:
   - Student: `demo@campus.test` / `demo1234`
   - Administrator: `admin@campus.test` / `admin1234`
   Preview reports and admin actions are saved only in that browser and are not shared with COMSATS. These demo credentials do not work on a Vercel deployment connected to Supabase.
2. Run `database/seed.sql` in the SQL Editor to add 6 sample issues.
3. For judge accounts on the live Supabase-backed deployment, create two accounts in Supabase Authentication (or via the app's sign-up flow), choose **Student** for the student account, and choose **Administrator** for the administrator account after promoting its profile. Do not use the local demo passwords for these real accounts. Choosing Administrator in the app does not grant admin access; the project owner must promote the account in Supabase:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL');
```
4. Share the real test-account credentials with judges through a private channel, and use non-sensitive test data. Never place production Supabase account passwords in the repository or frontend code.

## 7. Backend (optional, enables CSV export and admin API)
```bash
cd backend
cp .env.example .env     # SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (Settings, API, service_role)
npm install
npm run dev              # test: http://localhost:4000/api/health
```
Then in `frontend/.env` add `VITE_API_URL=http://localhost:4000`. Admins now see **Export CSV**.
**Never** put the service_role key in the frontend or commit it.

## 8. Push to GitHub (do this regularly, not once at the end)
```bash
git init
git add .
git commit -m "Initial project structure"
git branch -M main
git remote add origin https://github.com/YOU/campus-issue-reporter.git
git push -u origin main
```
Commit after every feature. Judges check commit history. `.env` is git-ignored.

## 9. Deploy the frontend on Vercel (3 min)
1. https://vercel.com, **Add New, Project**, import the repo.
2. **Root Directory:** `frontend`. Framework: Vite.
3. **Environment Variables:** add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (and `VITE_API_URL` if the backend is deployed).
4. **Deploy**, then copy the live URL into the README and the submission form.
5. Add that URL in Supabase, Authentication, URL Configuration.

## 10. Deploy the backend on Render (optional)
1. https://render.com, **New, Web Service**, connect the repo.
2. Root Directory `backend`, Build `npm install`, Start `npm start`.
3. Environment: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS=https://your-app.vercel.app`.
4. Put the Render URL in Vercel as `VITE_API_URL`, then redeploy. (Free tier sleeps; first call is slow.)

## Final checklist before submitting
- [ ] Live link opens, and sign-up, report, upvote work on it
- [ ] Demo credentials are in the README
- [ ] README validation section filled with real classmate feedback
- [ ] Repo is public with several commits spread over time
- [ ] No keys in the repo (search for `service_role`)
- [ ] Submit the Google Form before 28 Nov, 8:00 AM PKT

## Troubleshooting
| Problem | Fix |
|---|---|
| "new row violates row-level security" | Not signed in, or `schema.sql` didn't finish. Re-run it. |
| Photo upload fails | Run the schema/migration; check `issue-photos` exists; use a JPG, PNG, or WebP under 5 MB. |
| `tracking_id` column does not exist | Run `database/migrations/20261129_campus_issue_reporting.sql` in the Supabase SQL Editor. |
| Sign-up works but can't sign in | Email confirmation is on; disable it or confirm via email. |
| Map is blank grey | Check internet; OpenStreetMap tiles must load. |
| Pins don't update live | Re-run the realtime block at the end of `schema.sql`. |
