export interface Dish {
  id: string
  name: string
  photo?: string
  photoPath?: string
  rating?: number
  notes?: string
}

export interface Entry {
  id: string
  name: string
  mapsUrl: string
  date: string // YYYY-MM-DD
  rating: number // 0-10, decimals allowed
  review: string
  photos: string[] // display URLs
  photoPaths?: string[] // storage object paths (Supabase only)
  cuisine?: string
  dishes: Dish[]
  createdAt: number
}
