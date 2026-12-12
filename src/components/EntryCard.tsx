import { useEffect, useRef, useState } from 'react'
import type { Entry } from '../types'

const fmt = (n: number) => String(Math.round(n * 10) / 10)

interface Props {
  entry: Entry
  onEdit: () => void
  onDelete: () => void
  onPhoto: (photos: string[], index: number) => void
}

export default function EntryCard({ entry: e, onEdit, onDelete, onPhoto }: Props) {
  const ref = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([x]) => {
      if (x.isIntersecting) { setSeen(true); io.disconnect() }
    }, { threshold: 0.08 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const date = new Date(e.date + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <li className="relative pl-5 md:pl-10 pb-12 last:pb-0">
      <span className="absolute -left-[6px] top-3 h-3 w-3 rounded-full bg-sage ring-4 ring-paper" aria-hidden="true" />
      <article ref={ref} className={`fade ${seen ? 'in' : ''} bg-surface border border-line rounded-3xl p-5 sm:p-8`}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[15px] text-muted">
              {date}
              {e.cuisine && <span className="text-sage-dark"> · {e.cuisine}</span>}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl leading-tight mt-1 break-words">{e.name}</h2>
            {e.mapsUrl && (
              <a href={e.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-[15px] text-sage-dark underline underline-offset-4">
                View on Google Maps
              </a>
            )}
          </div>
          <p className="shrink-0 text-right" aria-label={`Overall score ${fmt(e.rating)} out of 10`}>
            <span className="font-display text-5xl sm:text-6xl text-terracotta leading-none">{fmt(e.rating)}</span>
            <span className="text-muted">/10</span>
          </p>
        </div>

        {e.review && (
          <p className="mt-6 leading-relaxed whitespace-pre-line max-w-prose rounded-2xl rounded-tl-sm border border-line bg-cream px-4 py-3 sm:px-5 sm:py-4">{e.review}</p>
        )}

        {e.photos.length > 0 && (
          <div className="mt-6 -mx-5 sm:mx-0 px-5 sm:px-0 flex gap-2 overflow-x-auto snap-x snap-mandatory pb-2">
            {e.photos.map((src, i) => (
              <button key={i} className="snap-start shrink-0 overflow-hidden rounded-xl" onClick={() => onPhoto(e.photos, i)} aria-label={`Open photo ${i + 1} of ${e.photos.length}`}>
                <img src={src} alt={`${e.name}, photo ${i + 1}`} loading="lazy" className="h-56 sm:h-64 w-auto max-w-[80vw] object-cover transition-transform duration-500 hover:scale-105" />
              </button>
            ))}
          </div>
        )}

        {e.dishes.length > 0 && (
          <div className="mt-8">
            <h3 className="text-[15px] uppercase tracking-wider text-muted mb-2">Dishes</h3>
            <ul className="divide-y divide-line">
              {e.dishes.map((d) => (
                <li key={d.id} className="py-4 flex gap-4">
                  {d.photo && (
                    <button className="shrink-0 overflow-hidden rounded-xl" onClick={() => onPhoto([d.photo!], 0)} aria-label={`Open photo of ${d.name}`}>
                      <img src={d.photo} alt={d.name} loading="lazy" className="h-20 w-20 object-cover transition-transform duration-500 hover:scale-105" />
                    </button>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <p className="font-medium">{d.name}</p>
                      {d.rating !== undefined && <p className="text-terracotta font-medium shrink-0">{fmt(d.rating)}/10</p>}
                    </div>
                    {d.notes && <p className="text-muted mt-2 whitespace-pre-line max-w-prose rounded-2xl rounded-tl-sm border border-line bg-cream px-3 py-2">{d.notes}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-line flex gap-5 text-[15px]">
          <button className="text-muted hover:text-ink underline underline-offset-4 py-2" onClick={onEdit}>Edit</button>
          <button className="text-muted hover:text-ink underline underline-offset-4 py-2" onClick={onDelete}>Delete</button>
        </div>
      </article>
    </li>
  )
}
