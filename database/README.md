# database/

| File | Purpose |
|---|---|
| `schema.sql` | Fresh-install tables, triggers, Row Level Security, photo bucket, and realtime. |
| `migrations/20261129_campus_issue_reporting.sql` | Upgrade an existing install for report tracking, priorities, nullable coordinates, status history, photo storage, and live issue updates. |
| `seed.sql` | Optional map-demo issues. Run after the schema/migration and account setup. |

## Tables
- `profiles`: one per user (`student` or `admin`)
- `issues`: public campus reports, tracking IDs, category, location, priority, optional coordinates/photo, status, and admin response
- `issue_status_history`: database-generated status/response timeline for each report
- `upvotes`: one row per (issue, user); a trigger keeps `issues.upvote_count` correct

## Security model (RLS)
- Anyone can **read** issues (public map).
- Only signed-in users can **create** issues and upvote.
- Only an admin can change an issue's **status** or admin response; the reporter or an admin can delete it.
- Users cannot edit upvote counts, ownership, or their own role (column-level grants).
- Reports and uploaded photos are publicly readable for the campus map/tracker; avoid sharing private or sensitive personal information.

## Upgrade an existing database
Run `migrations/20261129_campus_issue_reporting.sql` in the Supabase SQL Editor. It retains existing reports, normalizes legacy categories and statuses, assigns tracking IDs, and creates the status-history table, photo-storage bucket and policies, and realtime publication for live issue updates. Configure the frontend with the Supabase URL and anon/publishable key; never put the service-role key in the frontend.

## Make yourself an admin
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```
