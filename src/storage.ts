import type { Entry } from './types'
import { supabase } from './supabase'

export interface JournalStore {
  list(): Promise<Entry[]>
  save(entry: Entry): Promise<void>
  remove(id: string): Promise<void>
}

let dbPromise: Promise<IDBDatabase> | null = null
const openDb = () =>
  (dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('our-table', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('entries', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('entries', mode)
    const req = fn(tx.objectStore('entries'))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

const indexedDbStore: JournalStore = {
  list: () => run<Entry[]>('readonly', (s) => s.getAll()),
  save: async (entry) => { await run('readwrite', (s) => s.put(entry)) },
  remove: async (id) => { await run('readwrite', (s) => s.delete(id)) },
}

const BUCKET = 'photos'
const SIGNED_URL_TTL = 60 * 60 * 24

interface RowDish { id: string; name: string; photo?: string; rating?: number; notes?: string }
interface Row {
  id: string
  name: string
  maps_url: string
  date: string
  rating: number | string
  review: string
  photos: string[] | null
  cuisine: string | null
  dishes: RowDish[] | null
  created_at: number | string
}

async function signPaths(paths: string[]): Promise<Map<string, string>> {
  if (!supabase || paths.length === 0) return new Map()
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_TTL)
  if (error) throw error
  return new Map((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl as string] as [string, string]))
}

async function uploadDataUrl(dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await supabase!.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    upsert: false,
  })
  if (error) throw error
  return path
}

const supabaseStore: JournalStore = {
  async list() {
    const { data, error } = await supabase!
      .from('entries')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) throw error

    const rows = (data ?? []) as Row[]
    const paths = rows.flatMap((r) => [
      ...(r.photos ?? []),
      ...(r.dishes ?? []).map((d) => d.photo).filter((p): p is string => Boolean(p)),
    ])
    const urls = await signPaths(paths)

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      mapsUrl: r.maps_url,
      date: r.date,
      rating: Number(r.rating),
      review: r.review,
      photos: (r.photos ?? []).map((p) => urls.get(p) ?? ''),
      photoPaths: r.photos ?? [],
      cuisine: r.cuisine || undefined,
      createdAt: Number(r.created_at),
      dishes: (r.dishes ?? []).map((d) => ({
        id: d.id,
        name: d.name,
        rating: d.rating,
        notes: d.notes,
        photo: d.photo ? urls.get(d.photo) : undefined,
        photoPath: d.photo,
      })),
    }))
  },

  async save(entry) {
    const photoPaths = await Promise.all(
      entry.photos.map((p, i) => (p.startsWith('data:') ? uploadDataUrl(p) : entry.photoPaths?.[i] ?? '')),
    )
    const dishes: RowDish[] = await Promise.all(
      entry.dishes.map(async (d) => ({
        id: d.id,
        name: d.name,
        rating: d.rating,
        notes: d.notes,
        photo: d.photo?.startsWith('data:') ? await uploadDataUrl(d.photo) : d.photoPath,
      })),
    )
    const { error } = await supabase!.from('entries').upsert({
      id: entry.id,
      name: entry.name,
      maps_url: entry.mapsUrl,
      date: entry.date,
      rating: entry.rating,
      review: entry.review,
      photos: photoPaths.filter(Boolean),
      cuisine: entry.cuisine ?? '',
      dishes,
      created_at: entry.createdAt,
    })
    if (error) throw error
  },

  async remove(id) {
    const { data } = await supabase!.from('entries').select('photos,dishes').eq('id', id).maybeSingle()
    const row = data as Pick<Row, 'photos' | 'dishes'> | null
    const paths = [
      ...(row?.photos ?? []),
      ...(row?.dishes ?? []).map((d) => d.photo).filter((p): p is string => Boolean(p)),
    ]
    if (paths.length) {
      const { error } = await supabase!.storage.from(BUCKET).remove(paths)
      if (error) throw error
    }
    const { error } = await supabase!.from('entries').delete().eq('id', id)
    if (error) throw error
  },
}

export const store: JournalStore = supabase ? supabaseStore : indexedDbStore
