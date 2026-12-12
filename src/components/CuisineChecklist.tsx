import { useMemo, useState } from 'react'
import type { Entry } from '../types'
import { CUISINES } from '../cuisines'
import EntryCard from './EntryCard'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-')

interface Props {
  entries: Entry[]
  onBack: () => void
  onEdit: (entry: Entry) => void
  onDelete: (entry: Entry) => void
  onPhoto: (photos: string[], index: number) => void
}

export default function CuisineChecklist({ entries, onBack, onEdit, onDelete, onPhoto }: Props) {
  const [open, setOpen] = useState<string | null>(null)

  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>()
    for (const entry of entries) {
      if (!entry.cuisine) continue
      map.set(entry.cuisine, [...(map.get(entry.cuisine) ?? []), entry])
    }
    return map
  }, [entries])

  const cuisines = useMemo(() => {
    const known = new Set<string>(CUISINES)
    const extras = [...groups.keys()].filter((c) => !known.has(c))
    return [...CUISINES, ...extras].sort((a, b) => a.localeCompare(b))
  }, [groups])

  const ticked = cuisines.filter((c) => groups.has(c)).length

  return (
    <section aria-labelledby="cuisines-title" className="pt-8 sm:pt-12 pb-24">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 py-2 text-[15px] text-muted hover:text-ink transition-colors"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5m6-6-6 6 6 6" />
        </svg>
        Back to our memories
      </button>

      <h1 id="cuisines-title" className="font-display text-4xl sm:text-5xl mt-4">Cuisine checklist</h1>
      <p className="mt-3 text-lg text-muted max-w-xl">
        A tick appears for every cuisine we've eaten. Open a cuisine to see the memories inside.
      </p>

      <div className="mt-6 max-w-sm">
        <p className="text-[15px] text-muted">{ticked} of {cuisines.length} cuisines ticked</p>
        <div className="mt-2 h-1.5 rounded-full bg-cream border border-line overflow-hidden">
          <div className="h-full bg-sage rounded-full transition-[width] duration-700" style={{ width: `${(ticked / cuisines.length) * 100}%` }} />
        </div>
      </div>

      <ul className="mt-8 bg-surface border border-line rounded-3xl divide-y divide-line overflow-hidden">
        {cuisines.map((cuisine) => {
          const memories = groups.get(cuisine) ?? []
          const has = memories.length > 0
          const isOpen = open === cuisine
          const panelId = `cuisine-${slug(cuisine)}`
          return (
            <li key={cuisine}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : cuisine)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full flex items-center gap-4 px-4 sm:px-6 py-4 text-left hover:bg-cream/50 transition-colors"
              >
                <span
                  aria-hidden="true"
                  className={`grid place-items-center h-6 w-6 shrink-0 rounded-md border-2 transition-colors ${has ? 'bg-sage-dark border-sage-dark text-white' : 'border-line bg-cream/60 text-transparent'}`}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                </span>
                <span className="flex-1 min-w-0 font-medium text-base truncate">{cuisine}</span>
                <span className="shrink-0 text-[15px] text-muted">
                  {has ? `${memories.length} ${memories.length === 1 ? 'memory' : 'memories'}` : 'Not yet'}
                </span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 text-muted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              <div
                id={panelId}
                inert={!isOpen}
                className="grid transition-[grid-template-rows] duration-300 ease-out"
                style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
              >
                <div className="overflow-hidden">
                  {has ? (
                    <ol className="mr-4 sm:mr-6 ml-6 sm:ml-8 border-l border-line pt-2 pb-6">
                      {memories.map((entry) => (
                        <EntryCard
                          key={entry.id}
                          entry={entry}
                          onEdit={() => onEdit(entry)}
                          onDelete={() => onDelete(entry)}
                          onPhoto={onPhoto}
                        />
                      ))}
                    </ol>
                  ) : (
                    <p className="px-4 sm:px-6 pb-5 pl-14 sm:pl-16 text-muted">
                      No memories yet. Add a restaurant and tag it {cuisine} to tick this box.
                    </p>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
