import { useEffect, useMemo, useState } from 'react'
import { store } from './storage'
import { hasSession, supabaseConfigured } from './supabase'
import type { Entry } from './types'
import EntryCard from './components/EntryCard'
import EntryForm from './components/EntryForm'
import Lightbox from './components/Lightbox'
import Login from './components/Login'

const btn = 'bg-sage-dark text-white px-5 py-3 text-base font-medium rounded-xl hover:bg-ink transition-colors'

export default function App() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [editing, setEditing] = useState<Entry | 'new' | null>(null)
  const [box, setBox] = useState<{ photos: string[]; index: number } | null>(null)
  const [deleting, setDeleting] = useState<Entry | null>(null)
  const [toast, setToast] = useState('')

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
        <section className="py-14 sm:py-20">
          <figure className="mb-10 sm:mb-14">
            <div className="relative aspect-[16/7] w-full overflow-hidden rounded-3xl border border-line bg-cream">
              <div className="absolute inset-0 bg-linear-to-br from-sage/25 via-blush/25 to-gold/20" aria-hidden="true" />
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="font-display text-2xl sm:text-3xl text-sage-dark/70">Our table</p>
              </div>
            </div>
          </figure>
          <h1 className="font-display text-5xl sm:text-7xl leading-[1.05]">Good food. Great memories.</h1>
          <p className="mt-5 text-lg text-muted max-w-xl">
            Every place we've been, every dish we've tried, every memory worth keeping.
          </p>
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
