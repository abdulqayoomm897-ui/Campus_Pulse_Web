import { useEffect, useRef, useState } from 'react'
import { CAMPUS_LOCATIONS, CATEGORIES, PRIORITIES } from '../lib/constants'

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  location_name: '',
  location_details: '',
  priority: 'medium'
}
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO_SIZE = 5 * 1024 * 1024

export default function IssueForm({ onCancel, onSubmit, isDemo }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [locationNotice, setLocationNotice] = useState('')
  const [pin, setPin] = useState(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)
  const dirty = Boolean(photo || pin || Object.values(form).some((value) => value && value !== 'medium'))

  useEffect(() => {
    if (!photo) { setPreview(''); return undefined }
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  useEffect(() => {
    const warnBeforeLeave = (event) => {
      if (!dirty || busy) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeLeave)
    return () => window.removeEventListener('beforeunload', warnBeforeLeave)
  }, [dirty, busy])

  function closeForm() {
    if (busy) return
    if (dirty && !window.confirm('You have not submitted this report. Leave without saving it?')) return
    onCancel()
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setError('')
  }

  function choosePhoto(file) {
    if (!file) return
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Choose a JPG, PNG, or WebP photo.')
      return
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setError('This photo is larger than 5 MB. Choose a smaller image.')
      return
    }
    setError('')
    setPhoto(file)
  }

  function useMyLocation() {
    setLocationNotice('')
    if (!navigator.geolocation) {
      setLocationNotice('This browser cannot share a location. You can still select a campus area above.')
      return
    }
    setLocationNotice('Asking your browser for permission…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPin({ lat: coords.latitude, lng: coords.longitude })
        setLocationNotice('Your location is attached to this report and map pin.')
      },
      (geoError) => {
        const message = geoError.code === geoError.PERMISSION_DENIED
          ? 'Location permission was not given. Select a campus area instead—your report can still be submitted.'
          : 'We could not get your location. Select a campus area instead—your report can still be submitted.'
        setLocationNotice(message)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    )
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!form.category) { setError('Choose the type of problem you are reporting.'); return }
    if (!form.location_name) { setError('Choose a campus location.'); return }
    if (form.location_name === 'Other' && !form.location_details.trim()) {
      setError('Add a nearby landmark or location detail for “Other”.')
      return
    }
    setBusy(true)
    try {
      await onSubmit({ ...form, location_details: form.location_details.trim(), photo, lat: pin?.lat ?? null, lng: pin?.lng ?? null, onProgress: setProgress })
    } catch (submitError) {
      setError(submitError.message || 'The report could not be submitted. Please try again.')
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#f5f7f3] px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <button type="button" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#42627e] hover:text-[#173f65]" onClick={closeForm} disabled={busy}>
          <span aria-hidden="true">←</span> Back to campus
        </button>

        <div className="mb-7 rounded-2xl bg-gradient-to-r from-[#10231f] to-[#294b3b] px-5 py-6 text-white shadow-lg shadow-[#18362b]/10 sm:px-8 sm:py-8">
          <span className="text-xs font-bold uppercase tracking-[.18em] text-[#dfe8d4]">COMSATS Lahore · Campus care</span>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Report a campus issue</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-50">Tell us what needs attention. Your report will receive a tracking ID so you can follow its progress.</p>
        </div>

        {isDemo && <p role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Preview mode:</strong> reports are saved only in this browser and are not shared with COMSATS. Connect Supabase and apply the campus-report migration to store real reports.</p>}

        <form onSubmit={submit} className="space-y-6" aria-describedby={error ? 'report-error' : undefined}>
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="issue-info-title">
            <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-lg text-[#286c9c]" aria-hidden="true">▤</span>
              <div>
                <h2 id="issue-info-title" className="font-display text-lg font-bold text-slate-900">Issue information</h2>
                <p className="mt-1 text-sm text-slate-500">A clear description helps the campus team understand what is needed.</p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800" htmlFor="f-title">Issue title <span className="text-red-600">*</span></label>
              <input id="f-title" className="field !rounded-xl !border-slate-300 !px-4 !py-3 focus:!border-[#385f49]" required minLength={5} maxLength={120} value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="e.g. Broken lights in the second-floor corridor" />
              <p className="mt-1 text-right text-xs text-slate-400">{form.title.length}/120</p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-800" htmlFor="f-desc">What happened? <span className="text-red-600">*</span></label>
              <textarea id="f-desc" className="field !min-h-32 !rounded-xl !border-slate-300 !px-4 !py-3 focus:!border-[#385f49]" required minLength={10} maxLength={2000} rows={5} value={form.description} onChange={(event) => updateField('description', event.target.value)} placeholder="Describe what you noticed, where it affects people, and when it started. Please do not include private or sensitive information." />
              <p className="mt-1 text-xs text-slate-400">10–2,000 characters · Avoid including personal information.</p>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-800">Issue category <span className="text-red-600">*</span></legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CATEGORIES.map((category) => (
                  <label key={category.id} className={`flex min-h-[76px] cursor-pointer items-center gap-2 rounded-xl border p-3 transition-all hover:-translate-y-0.5 hover:border-[#94ab8e] hover:shadow-sm focus-within:ring-2 focus-within:ring-[#18362b]/70 ${form.category === category.id ? 'border-[#385f49] bg-[#f0f5e9] ring-2 ring-[#dfe8d4]' : 'border-slate-200 bg-white'}`}>
                    <input className="sr-only" type="radio" name="category" value={category.id} checked={form.category === category.id} onChange={() => updateField('category', category.id)} required />
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-lg" aria-hidden="true">{category.icon}</span>
                    <span className="text-xs font-semibold leading-4 text-slate-700 sm:text-sm">{category.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="location-title">
            <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-xl text-[#237e9b]" aria-hidden="true">⌖</span>
              <div>
                <h2 id="location-title" className="font-display text-lg font-bold text-slate-900">Where is it?</h2>
                <p className="mt-1 text-sm text-slate-500">Pick a campus area and add a room, floor, or nearby landmark.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800" htmlFor="f-location">Campus location <span className="text-red-600">*</span></label>
                <select id="f-location" className="field !rounded-xl !border-slate-300 !px-4 !py-3" required value={form.location_name} onChange={(event) => updateField('location_name', event.target.value)}>
                  <option value="">Choose a campus location</option>
                  {CAMPUS_LOCATIONS.map((location) => <option key={location} value={location}>{location}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800" htmlFor="f-location-details">Room, floor, or nearby landmark{form.location_name === 'Other' && <span className="text-red-600"> *</span>}</label>
                <input id="f-location-details" className="field !rounded-xl !border-slate-300 !px-4 !py-3" maxLength={300} required={form.location_name === 'Other'} value={form.location_details} onChange={(event) => updateField('location_details', event.target.value)} placeholder="e.g. Room 204, second floor" />
              </div>
            </div>

            <div className="rounded-xl border border-[#dfe8d4] bg-[#f7faf4] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Add an optional map pin</p>
                  <p className="mt-1 max-w-xl text-xs leading-5 text-slate-600">You choose whether to share a precise location. Your campus area selection works without location permission.</p>
                </div>
                <button type="button" className="btn !shrink-0 !rounded-xl !border-[#dfe8d4] !bg-white !text-[#385f49] hover:!bg-[#f0f5e9]" onClick={useMyLocation} disabled={busy}>
                  {pin ? 'Update my location' : 'Use my current location'}
                </button>
              </div>
              {locationNotice && <p className="mt-3 text-xs leading-5 text-[#385f49]" role="status">{locationNotice}</p>}
              {pin && <p className="mt-2 text-xs font-medium text-green-700">A map pin is attached. <button type="button" className="underline" onClick={() => { setPin(null); setLocationNotice('Precise location removed. The selected campus area will remain.')}}>Remove precise location</button></p>}
            </div>
            <p className="text-xs leading-5 text-slate-500">Reports and attached photos can be visible on the campus issue board. Do not include faces, private documents, or sensitive personal information.</p>
          </section>

          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="evidence-title">
            <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-xl text-violet-700" aria-hidden="true">▧</span>
              <div>
                <h2 id="evidence-title" className="font-display text-lg font-bold text-slate-900">Photo evidence <span className="font-normal text-slate-400">(optional)</span></h2>
                <p className="mt-1 text-sm text-slate-500">A photo can help the team understand the issue before they visit.</p>
              </div>
            </div>

            {!preview ? (
              <div
                onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); choosePhoto(event.dataTransfer.files?.[0]) }}
                className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors sm:p-10 ${dragging ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/40'}`}
              >
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl text-[#3679a5] shadow-sm" aria-hidden="true">⇧</span>
                <p className="mt-3 text-sm font-semibold text-slate-800">Drag a photo here, or choose a file</p>
                <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP · Up to 5 MB</p>
                <input ref={inputRef} className="sr-only" id="f-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { choosePhoto(event.target.files?.[0]); event.currentTarget.value = '' }} />
                <button type="button" className="btn mt-4 !rounded-xl !border-blue-200 !bg-white !text-[#1f5f8e] hover:!bg-blue-50" onClick={() => inputRef.current?.click()}>Browse photos</button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
                <img src={preview} alt="Preview of the photo you selected" className="h-40 w-full rounded-lg bg-slate-100 object-cover sm:w-56" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-800">{photo.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{(photo.size / 1024 / 1024).toFixed(2)} MB · Ready to upload</p>
                  <div className="mt-4 flex gap-2">
                    <button type="button" className="btn !rounded-lg !border-slate-200 !bg-white" onClick={() => inputRef.current?.click()}>Replace photo</button>
                    <button type="button" className="btn !rounded-lg !border-red-200 !bg-white !text-red-700 hover:!bg-red-50" onClick={() => { setPhoto(null); if (inputRef.current) inputRef.current.value = '' }}>Remove</button>
                  </div>
                </div>
                <input ref={inputRef} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { choosePhoto(event.target.files?.[0]); event.currentTarget.value = '' }} />
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="priority-title">
            <div>
              <h2 id="priority-title" className="font-display text-lg font-bold text-slate-900">How urgent is it?</h2>
              <p className="mt-1 text-sm text-slate-500">Choose the level that best describes the impact.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {PRIORITIES.map((priority) => (
                <label key={priority.id} className={`cursor-pointer rounded-xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-sm focus-within:ring-2 focus-within:ring-[#18362b]/70 ${form.priority === priority.id ? 'border-[#385f49] bg-[#f0f5e9] ring-2 ring-[#dfe8d4]' : 'border-slate-200'}`}>
                  <input className="sr-only" type="radio" name="priority" value={priority.id} checked={form.priority === priority.id} onChange={() => updateField('priority', priority.id)} />
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-800"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: priority.color }} />{priority.label}</span>
                  <span className="mt-2 block text-xs leading-5 text-slate-500">{priority.detail}</span>
                </label>
              ))}
            </div>
          </section>

          {error && <p id="report-error" role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

          <div className="flex flex-col-reverse gap-3 pb-6 sm:flex-row sm:justify-end">
            <button type="button" className="btn !rounded-xl !border-slate-300 !bg-white !px-6 !py-3" onClick={closeForm} disabled={busy}>Cancel</button>
            <button type="submit" className="btn !rounded-xl !bg-[#18362b] !px-7 !py-3 !text-white shadow-md shadow-[#18362b]/15 hover:!bg-[#294b3b]" disabled={busy}>
              {busy ? <><span className="animate-spin">◌</span>{progress || 'Submitting report…'}</> : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
