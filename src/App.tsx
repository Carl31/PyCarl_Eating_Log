import { useEffect, useMemo, useState } from 'react'
import { store } from './storage'
import { hasSession, supabaseConfigured } from './supabase'
import type { Entry } from './types'
import EntryCard from './components/EntryCard'
import EntryForm from './components/EntryForm'
import Lightbox from './components/Lightbox'
import Login from './components/Login'
import CuisineChecklist from './components/CuisineChecklist'
import heroImg from './public/hero.jpeg'
import heroTextImg from './public/hero_text.png'

const btn = 'bg-sage-dark text-white px-5 py-3 text-base font-medium rounded-xl hover:bg-ink transition-colors'

type View = 'journal' | 'cuisines'

export default function App() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [editing, setEditing] = useState<Entry | 'new' | null>(null)
  const [box, setBox] = useState<{ photos: string[]; index: number } | null>(null)
  const [deleting, setDeleting] = useState<Entry | null>(null)
  const [toast, setToast] = useState('')
  const [view, setView] = useState<View>('journal')

  async function load() {
    setLoading(true)
    setLoadError(false)
    try { setEntries(await store.list()) }
    catch (err) { console.error('Could not load entries', err); setLoadError(true) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    let cancelled = false
    async function boot() {
      if (supabaseConfigured && !(await hasSession())) {
        if (!cancelled) { setNeedsLogin(true); setLoading(false) }
        return
      }
      if (!cancelled) await load()
    }
    boot()
    return () => { cancelled = true }
  }, [])

  const sorted = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    [entries],
  )

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2400) }

  function go(next: View) {
    const root = document.documentElement
    const previous = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    window.scrollTo(0, 0)
    root.style.scrollBehavior = previous
    setView(next)
  }

  async function save(entry: Entry) {
    await store.save(entry)
    setEntries(await store.list())
    setEditing(null)
    flash('Restaurant saved')
  }

  async function remove(entry: Entry) {
    await store.remove(entry.id)
    setEntries((prev) => prev.filter((e) => e.id !== entry.id))
    setDeleting(null)
    flash('Entry deleted')
  }

  if (needsLogin) return <Login onDone={() => { setNeedsLogin(false); load() }} />

  return (
    <>
      <div className="site-bg" aria-hidden="true" />
      <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-line">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-2xl leading-none">Py &amp; Carl's Eating Log</p>
            <p className="text-[15px] text-muted mt-1 hidden sm:block">A collection of places we've been.</p>
          </div>
          <button className={btn} onClick={() => setEditing('new')}>+ Add Restaurant</button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 sm:px-6">
        <div key={view} className="page">
          {view === 'journal' ? (
            <>
              <section className="pt-10 sm:pt-14 pb-12 sm:pb-16">
                <h1 className="sr-only">Py &amp; Carl's Eating Log</h1>
                <figure>
                  <div className="relative aspect-[4/3] sm:aspect-[16/9] w-full overflow-hidden rounded-3xl border border-line bg-cream">
                    <img
                      src={heroImg}
                      alt="A table spread with home-cooked dishes, a fresh salad and a homemade pie"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-ink/70 via-ink/30 to-ink/15" aria-hidden="true" />
                    <div className="absolute inset-0 flex items-center justify-center p-5 sm:p-8">
                      <img
                        src={heroTextImg}
                        alt="2 Pepa Pigs"
                        className="max-h-full w-[62%] max-w-[320px] object-contain drop-shadow-lg"
                      />
                    </div>
                  </div>
                </figure>
                <button
                  type="button"
                  onClick={() => go('cuisines')}
                  className="group mt-8 inline-flex w-full sm:w-auto items-center justify-center gap-3 bg-sage-dark text-white px-6 sm:px-8 py-4 rounded-2xl hover:bg-ink transition-colors"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <path d="m8 12 2.5 2.5L16 9" />
                  </svg>
                  <span className="font-display text-2xl sm:text-3xl leading-none">See cuisine checklist</span>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </button>
              </section>

              <section aria-label="Restaurant timeline" className="pb-24">
                {loading && <p className="text-muted" role="status">Loading your journal…</p>}
                {loadError && (
                  <p className="text-ink border border-line bg-surface p-4" role="alert">
                    Your saved entries couldn't be loaded. Check that your browser allows site storage, then refresh.
                  </p>
                )}
                {!loading && !loadError && sorted.length === 0 && (
                  <div className="border border-dashed border-line bg-surface p-8 sm:p-12 text-center rounded-3xl">
                    <h2 className="font-display text-3xl">Your journal is empty</h2>
                    <p className="text-muted mt-2 mb-6">Add the first place you've been together.</p>
                    <button className={btn} onClick={() => setEditing('new')}>+ Add Restaurant</button>
                  </div>
                )}
                {sorted.length > 0 && (
                  <ol className="ml-2 md:ml-6 border-l border-line">
                    {sorted.map((e) => (
                      <EntryCard
                        key={e.id}
                        entry={e}
                        onEdit={() => setEditing(e)}
                        onDelete={() => setDeleting(e)}
                        onPhoto={(photos, index) => setBox({ photos, index })}
                      />
                    ))}
                  </ol>
                )}
              </section>
            </>
          ) : (
            <CuisineChecklist
              entries={sorted}
              onBack={() => go('journal')}
              onEdit={(entry) => setEditing(entry)}
              onDelete={(entry) => setDeleting(entry)}
              onPhoto={(photos, index) => setBox({ photos, index })}
            />
          )}
        </div>
      </main>

      {editing && (
        <EntryForm initial={editing === 'new' ? null : editing} onSave={save} onClose={() => setEditing(null)} />
      )}
      {box && <Lightbox photos={box.photos} index={box.index} onClose={() => setBox(null)} />}

      {deleting && (
        <div className="backdrop fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" onClick={() => setDeleting(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="del-title" className="panel bg-surface rounded-3xl p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h2 id="del-title" className="font-display text-2xl">Delete {deleting.name}?</h2>
            <p className="text-muted mt-2">This removes the entry, its photos and dishes. It can't be undone.</p>
            <div className="mt-6 flex gap-3 justify-end">
              <button autoFocus className="px-5 py-3 border border-line rounded-xl" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="px-5 py-3 bg-ink text-white rounded-xl" onClick={() => remove(deleting)}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="swap fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-sage-dark text-white px-5 py-3 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </>
  )
}
