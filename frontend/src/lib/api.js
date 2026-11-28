// Single data layer. Components never talk to Supabase directly.
// With keys -> Supabase. Without keys -> localStorage demo mode.
import { supabase, isDemo } from './supabase'
import { SEED } from './seed'
import { compressImage, blobToDataUrl } from './image'
import { CATEGORIES, PRIORITIES } from './constants'

const LS = { issues: 'cir_demo_issues', ups: 'cir_demo_upvotes' }
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const PUBLIC_ISSUE_COLUMNS = 'id,tracking_id,title,description,category,location_name,location_details,priority,lat,lng,image_url,status,admin_response,upvote_count,created_at,updated_at'
const allowedCategories = new Set(CATEGORIES.map((category) => category.id))
const allowedPriorities = new Set(PRIORITIES.map((priority) => priority.id))
const makeTrackingId = () => `CUI-${crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`
const LEGACY_CATEGORIES = {
  lighting: 'electricity',
  waste: 'cleanliness',
  road: 'infrastructure',
  access: 'infrastructure',
  safety: 'security',
  transport: 'other',
  carpool: 'other'
}
const normalizeIssue = (issue) => {
  const status = issue.status === 'open' ? 'pending' : issue.status || 'pending'
  return {
    ...issue,
    tracking_id: issue.tracking_id || makeTrackingId(),
    category: LEGACY_CATEGORIES[issue.category] || issue.category,
    status,
    priority: issue.priority || 'medium',
    location_details: issue.location_details || '',
    status_history: issue.status_history || [{ status, created_at: issue.created_at }]
  }
}
const demoIssues = () => {
  const saved = read(LS.issues, null)
  const rows = saved || SEED
  const normalized = rows.map(normalizeIssue)
  if (!saved || rows.some((row, index) => row.tracking_id !== normalized[index].tracking_id || row.status !== normalized[index].status || row.category !== normalized[index].category || !row.priority || !row.status_history)) {
    write(LS.issues, normalized)
  }
  return normalized
}
const newest = (a, b) => new Date(b.created_at) - new Date(a.created_at)

// ---------- Issues ----------
export async function listIssues() {
  if (isDemo) return [...demoIssues()].sort(newest)
  const { data, error } = await supabase
    .from('issues').select(PUBLIC_ISSUE_COLUMNS).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data.map((issue) => ({ ...issue, reporter_name: 'Campus community' }))
}

export async function createIssue(user, { title, description, location_name, location_details, category, priority, lat, lng, photo, onProgress = () => {} }) {
  const cleanTitle = title.trim()
  const cleanDescription = description.trim()
  const cleanLocation = location_name.trim()
  const cleanDetails = location_details.trim()
  if (cleanTitle.length < 5 || cleanTitle.length > 120) throw new Error('Issue title must be between 5 and 120 characters.')
  if (cleanDescription.length < 10 || cleanDescription.length > 2000) throw new Error('Please describe the issue in 10 to 2,000 characters.')
  if (!allowedCategories.has(category)) throw new Error('Choose a valid issue category.')
  if (!allowedPriorities.has(priority)) throw new Error('Choose an issue priority.')
  if (!cleanLocation || cleanLocation.length > 120) throw new Error('Choose a campus location.')
  if (cleanDetails.length > 300) throw new Error('Location details must be 300 characters or fewer.')
  if ((lat == null) !== (lng == null) || (lat != null && (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180))) {
    throw new Error('The selected map location is invalid. Choose your location again or leave it blank.')
  }
  if (!isDemo && !user?.id) throw new Error('Sign in before submitting a campus report.')

  let image_url = null
  let uploadedPath = null
  if (photo) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) throw new Error('Upload a JPG, PNG, or WebP image.')
    if (photo.size > 5 * 1024 * 1024) throw new Error('Choose a photo smaller than 5 MB.')
    onProgress('Preparing your photo…')
    const blob = await compressImage(photo, 1600, 0.82)
    if (isDemo) {
      image_url = await blobToDataUrl(blob)
    } else {
      uploadedPath = `${user.id}/${crypto.randomUUID()}.jpg`
      onProgress('Uploading your photo…')
      const { error: upErr } = await supabase.storage.from('issue-photos').upload(uploadedPath, blob, { contentType: 'image/jpeg', upsert: false })
      if (upErr) throw new Error(`Photo upload failed: ${upErr.message}`)
      image_url = supabase.storage.from('issue-photos').getPublicUrl(uploadedPath).data.publicUrl
    }
  }

  const row = {
    title: cleanTitle,
    description: cleanDescription,
    location_name: cleanLocation,
    location_details: cleanDetails || null,
    category,
    priority,
    lat,
    lng,
    image_url
  }

  if (isDemo) {
    const existing = demoIssues()
    let tracking_id = makeTrackingId()
    while (existing.some((issue) => issue.tracking_id === tracking_id)) tracking_id = makeTrackingId()
    const created_at = new Date().toISOString()
    const issue = {
      ...row,
      id: crypto.randomUUID(),
      tracking_id,
      status: 'pending',
      admin_response: null,
      status_history: [{ status: 'pending', response: null, created_at }],
      upvote_count: 0,
      reporter_name: user?.user_metadata?.full_name || 'You',
      created_at,
      updated_at: created_at
    }
    write(LS.issues, [issue, ...existing])
    return issue
  }
  onProgress('Saving your report…')
  const { data, error } = await supabase.from('issues').insert(row).select(PUBLIC_ISSUE_COLUMNS).single()
  if (error) {
    if (uploadedPath) {
      const { error: cleanupError } = await supabase.storage.from('issue-photos').remove([uploadedPath])
      if (cleanupError) console.error('Could not remove the photo after report creation failed.', cleanupError)
    }
    throw new Error(`Report could not be saved: ${error.message}`)
  }
  return data
}

export async function findIssueByTrackingId(value) {
  const trackingId = value.trim().toUpperCase()
  if (!/^CUI-[A-Z0-9]{16}$/.test(trackingId)) throw new Error('Enter a tracking ID in the format CUI-XXXXXXXXXXXXXXXX.')
  if (isDemo) {
    const issue = demoIssues().find((row) => row.tracking_id === trackingId)
    if (!issue) throw new Error('We could not find a report with that tracking ID.')
    return issue
  }
  const { data: issue, error } = await supabase.from('issues')
    .select(PUBLIC_ISSUE_COLUMNS)
    .eq('tracking_id', trackingId)
    .maybeSingle()
  if (error) throw new Error(`Could not look up this report: ${error.message}`)
  if (!issue) throw new Error('We could not find a report with that tracking ID.')
  const { data: history, error: historyError } = await supabase.from('issue_status_history')
    .select('status,response,created_at')
    .eq('issue_id', issue.id)
    .order('created_at', { ascending: true })
  if (historyError) throw new Error(`Report found, but its status history could not be loaded: ${historyError.message}`)
  return { ...issue, status_history: history }
}

export async function updateStatus(id, status, adminResponse = '') {
  if (isDemo) {
    const updatedAt = new Date().toISOString()
    write(LS.issues, demoIssues().map((i) => (i.id === id ? {
      ...i,
      status,
      admin_response: adminResponse.trim() || null,
      updated_at: updatedAt,
      status_history: [...(i.status_history || []), { status, response: adminResponse.trim() || null, created_at: updatedAt }]
    } : i)))
    return
  }
  const { error } = await supabase.from('issues').update({ status, admin_response: adminResponse.trim() || null }).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteIssue(id) {
  if (isDemo) { write(LS.issues, demoIssues().filter((i) => i.id !== id)); return }
  const { error } = await supabase.from('issues').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------- Upvotes ----------
export async function listMyUpvotes(userId) {
  if (isDemo) return read(LS.ups, {})[userId] || []
  const { data, error } = await supabase.from('upvotes').select('issue_id').eq('user_id', userId)
  if (error) throw new Error(error.message)
  return data.map((r) => r.issue_id)
}

export async function setUpvote(user, issueId, on) {
  if (isDemo) {
    const all = read(LS.ups, {})
    const mine = new Set(all[user.id] || [])
    on ? mine.add(issueId) : mine.delete(issueId)
    all[user.id] = [...mine]
    write(LS.ups, all)
    write(LS.issues, demoIssues().map((i) => (i.id === issueId ? { ...i, upvote_count: Math.max(0, i.upvote_count + (on ? 1 : -1)) } : i)))
    return
  }
  const q = on
    ? supabase.from('upvotes').insert({ issue_id: issueId })
    : supabase.from('upvotes').delete().eq('issue_id', issueId).eq('user_id', user.id)
  const { error } = await q
  if (error) throw new Error(error.message)
}

// ---------- Live updates ----------
export function subscribeIssues(onChange) {
  if (isDemo) return () => {}
  const channel = supabase
    .channel('issues-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, onChange)
    .subscribe()
  return () => supabase.removeChannel(channel)
}

export function subscribeIssue(issueId, onChange) {
  if (isDemo) return () => {}
  const channel = supabase
    .channel(`issue-tracking-${issueId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'issues',
      filter: `id=eq.${issueId}`
    }, onChange)
    .subscribe()
  return () => supabase.removeChannel(channel)
}

// ---------- Optional backend (admin CSV export) ----------
export const API_URL = import.meta.env.VITE_API_URL || ''

export async function downloadCsv() {
  if (!API_URL || isDemo) throw new Error('Backend URL is not configured (VITE_API_URL)')
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Please sign in before exporting CSV')
  const res = await fetch(`${API_URL}/api/issues/export.csv`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Export failed')
  const url = URL.createObjectURL(await res.blob())
  const a = Object.assign(document.createElement('a'), { href: url, download: 'campus-issues.csv' })
  a.click()
  URL.revokeObjectURL(url)
}
