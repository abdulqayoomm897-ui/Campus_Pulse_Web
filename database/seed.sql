-- OPTIONAL demo data so the map isn't empty when judges open it.
-- Run AFTER schema.sql and AFTER you have signed up once in the app.
-- It attaches the sample issues to the oldest user account.
-- Run it in the SQL Editor (postgres role bypasses the column grants).

insert into public.issues (user_id, title, description, location_name, category, status, lat, lng, upvote_count)
select p.id, v.title, v.description, v.location_name, v.category, v.status, v.lat, v.lng, v.votes
from (select id from public.profiles order by created_at limit 1) p,
(values
  ('Streetlight out near the main gate',    'The lamp has been dark for over a week. Hard to see after Maghrib.', 'Main gate',         'electricity',  'pending',     31.40105, 74.20760, 14),
  ('Water cooler leaking in Block A',       'Constant puddle in the corridor, a slip hazard.',                    'Block A corridor',  'water',     'in_progress', 31.40050, 74.20830, 9),
  ('Large pothole at the parking exit',     'Damages bike tyres. Gets worse after rain.',                         'Student parking',   'infrastructure', 'pending', 31.39970, 74.20690, 21),
  ('Poorly lit walkway to the hostels',     'Several students feel unsafe walking back late.',                    'Hostel walkway',    'security',      'pending', 31.39900, 74.20900, 27),
  ('Overflowing bins behind the cafeteria', 'Not emptied for days, attracting stray animals.',                    'Main cafeteria',    'cleanliness',   'pending', 31.40030, 74.20960, 6),
  ('No ramp at library side entrance',      'Wheelchair users have to go around the whole building.',             'Library entrance',  'infrastructure', 'resolved', 31.40130, 74.20880, 11)
) as v(title, description, location_name, category, status, lat, lng, votes);
