import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const JOURNAL_EMAIL = (import.meta.env.VITE_JOURNAL_EMAIL as string | undefined) ?? ''

export const supabase = url && anonKey ? createClient(url, anonKey) : null
export const supabaseConfigured = supabase !== null

export async function hasSession(): Promise<boolean> {
  if (!supabase) return true
  const { data } = await supabase.auth.getSession()
  return Boolean(data.session)
}

export async function signInWithPasscode(passcode: string): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.auth.signInWithPassword({ email: JOURNAL_EMAIL, password: passcode })
  if (error) throw error
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut()
}
