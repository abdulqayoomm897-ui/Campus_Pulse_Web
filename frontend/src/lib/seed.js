const h = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString()

// Sample data used only in DEMO MODE (no Supabase keys configured).
export const SEED = [
  { id: 's1', user_id: 'seed', reporter_name: 'Ayesha', title: 'Streetlight out near the main gate', description: 'The lamp has been dark for over a week. Hard to see after Maghrib.', location_name: 'Main gate', category: 'lighting', status: 'open', lat: 31.40105, lng: 74.2076, image_url: null, upvote_count: 14, created_at: h(30) },
  { id: 's2', user_id: 'seed', reporter_name: 'Hamza', title: 'Water cooler leaking in Block A', description: 'Constant puddle in the corridor, a slip hazard.', location_name: 'Block A corridor', category: 'water', status: 'in_progress', lat: 31.4005, lng: 74.2083, image_url: null, upvote_count: 9, created_at: h(52) },
  { id: 's3', user_id: 'seed', reporter_name: 'Bilal', title: 'Large pothole at the parking exit', description: 'Damages bike tyres. Gets worse after rain.', location_name: 'Student parking', category: 'road', status: 'open', lat: 31.3997, lng: 74.2069, image_url: null, upvote_count: 21, created_at: h(80) },
  { id: 's4', user_id: 'seed', reporter_name: 'Sana', title: 'Poorly lit walkway to the hostels', description: 'Several students feel unsafe walking back late.', location_name: 'Hostel walkway', category: 'safety', status: 'open', lat: 31.399, lng: 74.209, image_url: null, upvote_count: 27, created_at: h(120) },
  { id: 's5', user_id: 'seed', reporter_name: 'Usman', title: 'Overflowing bins behind the cafeteria', description: 'Not emptied for days, attracting stray animals.', location_name: 'Main cafeteria', category: 'waste', status: 'open', lat: 31.4003, lng: 74.2096, image_url: null, upvote_count: 6, created_at: h(8) },
  { id: 's6', user_id: 'seed', reporter_name: 'Maryam', title: 'No ramp at library side entrance', description: 'Wheelchair users have to go around the whole building.', location_name: 'Library entrance', category: 'access', status: 'resolved', lat: 31.4013, lng: 74.2088, image_url: null, upvote_count: 11, created_at: h(200) }
]
