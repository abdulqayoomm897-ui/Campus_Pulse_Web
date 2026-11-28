// Map centre: COMSATS University Islamabad, Lahore Campus. Change for your own campus.
export const CAMPUS_CENTER = [31.4005, 74.2085]
export const DEFAULT_ZOOM = 17
export const CAMPUS_AREAS = [
  { name: 'Main Gate', coords: [31.40105, 74.2076], icon: '↗' },
  { name: 'Block A', coords: [31.4005, 74.2083], icon: '▦' },
  { name: 'Library', coords: [31.4013, 74.2088], icon: '▤' },
  { name: 'Student Parking', coords: [31.3997, 74.2069], icon: 'P' },
  { name: 'Cafeteria', coords: [31.4003, 74.2096], icon: '⌂' },
  { name: 'Hostel Walkway', coords: [31.399, 74.209], icon: '↔' }
]

export const CAMPUS_IMAGES = {
  gate: 'https://lahore.comsats.edu.pk/new/assets/img/lahore/campus-main-gate.jpg',
  campus: 'https://lahore.comsats.edu.pk/new/assets/img/lahore/cuilahore-campus.jpg'
}
export const CAMPUS_VIDEO_URL = 'https://lahore.comsats.edu.pk/new/assets/videos/cui-lahore.mp4'

export const CATEGORIES = [
  { id: 'electricity', label: 'Electricity', icon: '⚡', color: '#E9A11B' },
  { id: 'water', label: 'Water and plumbing', icon: '💧', color: '#2581C4' },
  { id: 'cleanliness', label: 'Cleanliness', icon: '♻', color: '#378B61' },
  { id: 'infrastructure', label: 'Infrastructure', icon: '🏗', color: '#D07345' },
  { id: 'classroom_equipment', label: 'Classroom equipment', icon: '▤', color: '#755BC7' },
  { id: 'security', label: 'Security', icon: '🛡', color: '#CF4F52' },
  { id: 'internet', label: 'Internet and Wi-Fi', icon: '⌁', color: '#39889D' },
  { id: 'other', label: 'Other', icon: '＋', color: '#687987' }
]

export const STATUSES = [
  { id: 'pending', label: 'Pending', tone: 'bg-blue-100 text-blue-800', color: '#2878BD' },
  { id: 'in_progress', label: 'In progress', tone: 'bg-amber-100 text-amber-900', color: '#D89725' },
  { id: 'resolved', label: 'Resolved', tone: 'bg-green-100 text-green-800', color: '#43885D' },
  { id: 'rejected', label: 'Rejected', tone: 'bg-red-100 text-red-800', color: '#C74A4A' }
]

export const catById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1]
export const statusById = (id) => STATUSES.find((s) => s.id === (id === 'open' ? 'pending' : id)) || STATUSES[0]
export const statusColor = (id) => statusById(id).color

export const CAMPUS_LOCATIONS = [
  'Academic Block A',
  'Academic Block B',
  'Academic Block C',
  'Library',
  'Cafeteria',
  'Parking Area',
  'Sports Complex',
  'Administration Block',
  'Other'
]

export const PRIORITIES = [
  { id: 'low', label: 'Low', detail: 'Can be addressed during routine maintenance', color: '#43885D' },
  { id: 'medium', label: 'Medium', detail: 'Affects classes or daily campus use', color: '#D89725' },
  { id: 'high', label: 'High', detail: 'Needs urgent attention for safety or access', color: '#C74A4A' }
]

export function timeAgo(iso) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  const steps = [[86400, 'd'], [3600, 'h'], [60, 'min']]
  for (const [secs, unit] of steps) if (s >= secs) return `${Math.floor(s / secs)} ${unit} ago`
  return 'just now'
}
