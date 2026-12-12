import { useEffect, useState } from 'react'
import type { Entry } from '../types'
import { ACCEPT, toPhotos } from '../image'
import { CUISINES } from '../cuisines'

interface Draft { id: string; name: string; photo?: string; photoPath?: string; rating: string; notes: string }
interface Props { initial: Entry | null; onSave: (e: Entry) => Promise<void>; onClose: () => void }

const field = 'w-full border border-line bg-surface px-4 py-3 text-base rounded-xl focus:border-sage-dark'
const label = 'block text-[15px] font-medium mb-1'
const fileInput = 'block w-full text-base text-muted file:mr-3 file:border-0 file:bg-sage-dark file:text-white file:px-4 file:py-3 file:rounded-xl file:cursor-pointer'
const outOfRange = (s: string) => s.trim() !== '' && !(Number(s) >= 0 && Number(s) <= 10)
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
const newDish = (): Draft => ({ id: crypto.randomUUID(), name: '', rating: '', notes: '' })

export default function EntryForm({ initial, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [url, setUrl] = useState(initial?.mapsUrl ?? '')
  const [date, setDate] = useState(initial?.date ?? today())
  const [rating, setRating] = useState(initial ? String(initial.rating) : '')
  const [review, setReview] = useState(initial?.review ?? '')
  const [cuisine, setCuisine] = useState(initial?.cuisine ?? '')
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? [])
  const [photoPaths, setPhotoPaths] = useState<string[]>(initial?.photoPaths ?? [])
  const [dishes, setDishes] = useState<Draft[]>(
    initial?.dishes.map((d) => ({ ...d, rating: d.rating === undefined ? '' : String(d.rating), notes: d.notes ?? '' })) ?? [],
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const setDish = (id: string, patch: Partial<Draft>) => setDishes((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  async function addPhotos(files: FileList | null, input: HTMLInputElement) {
    setBusy(true); setMessage('')
    try {
      const added = await toPhotos(files)
      setPhotos((p) => [...p, ...added])
      setPhotoPaths((p) => [...p, ...added.map(() => '')])
    }
    catch { setMessage('One of those images could not be read.') }
    finally { setBusy(false); input.value = '' }
  }

  async function addDishPhoto(id: string, files: FileList | null, input: HTMLInputElement) {
    try { const [photo] = await toPhotos(files); if (photo) setDish(id, { photo, photoPath: undefined }) }
    catch { setMessage('That image could not be read.') }
    finally { input.value = '' }
  }

  function validate() {
    const err: Record<string, string> = {}
    if (!name.trim()) err.name = 'Enter the restaurant name.'
    if (!date) err.date = 'Choose the date you visited.'
    if (rating.trim() === '' || outOfRange(rating)) err.rating = 'Enter a score from 0 to 10, e.g. 8.5.'
    if (url.trim()) {
      try { if (!/^https?:$/.test(new URL(url.trim()).protocol)) throw 0 } catch { err.url = 'Enter a full link starting with https://' }
    }
    dishes.forEach((d) => { if (outOfRange(d.rating)) err[`dish-${d.id}`] = 'Dish score must be from 0 to 10.' })
    setErrors(err)
    return Object.keys(err).length === 0
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!validate()) return
    setBusy(true); setMessage('')
    const entry: Entry = {
      id: initial?.id ?? crypto.randomUUID(),
      createdAt: initial?.createdAt ?? Date.now(),
      name: name.trim(), mapsUrl: url.trim(), date, review: review.trim(), photos, photoPaths,
      cuisine: cuisine || undefined,
      rating: Number(rating),
      dishes: dishes.filter((d) => d.name.trim()).map((d) => ({
        id: d.id, name: d.name.trim(), photo: d.photo, photoPath: d.photoPath,
        rating: d.rating.trim() === '' ? undefined : Number(d.rating),
        notes: d.notes.trim() || undefined,
      })),
    }
    try { await onSave(entry) }
    catch { setMessage('Could not save. Your browser storage may be full or blocked.'); setBusy(false) }
  }

  const err = (k: string) => errors[k] && <p id={`err-${k}`} className="text-[15px] text-ink mt-1 border-l-2 border-gold pl-2">{errors[k]}</p>

  return (
    <div className="backdrop fixed inset-0 z-40 bg-ink/40 flex items-end sm:items-center justify-center" onClick={onClose}>
      <form
        role="dialog" aria-modal="true" aria-labelledby="form-title" noValidate onSubmit={submit}
        className="panel bg-surface w-full sm:max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="form-title" className="font-display text-3xl mb-6">{initial ? 'Edit restaurant' : 'Add a restaurant'}</h2>

        <div className="space-y-5">
          <div>
            <label htmlFor="name" className={label}>Restaurant name *</label>
            <input id="name" autoFocus className={field} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby="err-name" />
            {err('name')}
          </div>
          <div>
            <label htmlFor="url" className={label}>Google Maps link</label>
            <input id="url" type="url" inputMode="url" placeholder="https://maps.app.goo.gl/…" className={field} value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={!!errors.url} aria-describedby="err-url" />
            {err('url')}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="date" className={label}>Date visited *</label>
              <input id="date" type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.date} aria-describedby="err-date" />
              {err('date')}
            </div>
            <div>
              <label htmlFor="rating" className={label}>Overall score /10 *</label>
              <input id="rating" type="number" inputMode="decimal" min={0} max={10} step={0.1} className={field} value={rating} onChange={(e) => setRating(e.target.value)} aria-invalid={!!errors.rating} aria-describedby="err-rating" />
              {err('rating')}
            </div>
          </div>

          <div>
            <label htmlFor="cuisine" className={label}>Cuisine</label>
            <select id="cuisine" className={field} value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
              <option value="">Not tagged</option>
              {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <p className="text-[15px] text-muted mt-1">Links this place to the cuisine checklist.</p>
          </div>

          <div>
            <label htmlFor="review" className={label}>Review</label>
            <textarea id="review" rows={5} className={field} placeholder="The food, the atmosphere, the service, how the evening felt…" value={review} onChange={(e) => setReview(e.target.value)} />
          </div>

          <fieldset>
            <legend className={label}>Photos</legend>
            <input type="file" accept={ACCEPT} multiple className={fileInput} aria-label="Upload photos" onChange={(e) => addPhotos(e.target.files, e.target)} />
            {photos.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2">
                {photos.map((src, i) => (
                  <li key={i} className="relative">
                    <img src={src} alt={`Selected photo ${i + 1}`} className="aspect-square w-full object-cover rounded-xl" />
                    <button type="button" className="absolute top-1 right-1 h-9 w-9 bg-ink/70 text-white rounded-full text-xl" aria-label={`Remove photo ${i + 1}`} onClick={() => { setPhotos((p) => p.filter((_, j) => j !== i)); setPhotoPaths((p) => p.filter((_, j) => j !== i)) }}>×</button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          <fieldset>
            <legend className={label}>Dishes ordered</legend>
            <div className="space-y-4">
              {dishes.map((d, n) => (
                <div key={d.id} className="border border-line rounded-2xl p-4 space-y-3">
                  <div className="grid grid-cols-[1fr_6.5rem] gap-3">
                    <div>
                      <label htmlFor={`dn-${d.id}`} className={label}>Dish {n + 1} name</label>
                      <input id={`dn-${d.id}`} className={field} value={d.name} onChange={(e) => setDish(d.id, { name: e.target.value })} />
                    </div>
                    <div>
                      <label htmlFor={`dr-${d.id}`} className={label}>Score</label>
                      <input id={`dr-${d.id}`} type="number" inputMode="decimal" min={0} max={10} step={0.1} className={field} value={d.rating} onChange={(e) => setDish(d.id, { rating: e.target.value })} aria-describedby={`err-dish-${d.id}`} />
                    </div>
                  </div>
                  {err(`dish-${d.id}`)}
                  <div>
                    <label htmlFor={`dd-${d.id}`} className={label}>Notes</label>
                    <input id={`dd-${d.id}`} className={field} value={d.notes} onChange={(e) => setDish(d.id, { notes: e.target.value })} />
                  </div>
                  <div className="flex items-center gap-3">
                    {d.photo && <img src={d.photo} alt={`${d.name || 'Dish'} preview`} className="h-16 w-16 object-cover rounded-xl" />}
                    <input type="file" accept={ACCEPT} className={fileInput} aria-label={`Photo for dish ${n + 1}`} onChange={(e) => addDishPhoto(d.id, e.target.files, e.target)} />
                  </div>
                  <div className="flex gap-4 text-[15px]">
                    {d.photo && <button type="button" className="underline underline-offset-4 text-muted py-2" onClick={() => setDish(d.id, { photo: undefined, photoPath: undefined })}>Remove photo</button>}
                    <button type="button" className="underline underline-offset-4 text-muted py-2" onClick={() => setDishes((ds) => ds.filter((x) => x.id !== d.id))}>Remove dish</button>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="mt-3 px-4 py-3 border border-line rounded-xl text-base hover:border-sage-dark" onClick={() => setDishes((ds) => [...ds, newDish()])}>+ Add dish</button>
          </fieldset>
        </div>

        {message && <p role="alert" className="mt-5 border-l-2 border-gold pl-2">{message}</p>}

        <div className="mt-8 flex gap-3 justify-end">
          <button type="button" className="px-5 py-3 border border-line rounded-xl" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={busy} className="px-5 py-3 bg-sage-dark text-white font-medium rounded-xl hover:bg-ink disabled:opacity-60">
            {busy ? 'Working…' : 'Save Restaurant'}
          </button>
        </div>
      </form>
    </div>
  )
}
