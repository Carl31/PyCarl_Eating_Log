import { useState } from 'react'
import { JOURNAL_EMAIL, signInWithPasscode } from '../supabase'

interface Props { onDone: () => void }

export default function Login({ onDone }: Props) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) { setError('Enter the passcode.'); return }
    setBusy(true)
    setError('')
    try {
      await signInWithPasscode(code.trim())
      onDone()
    } catch {
      setError('That passcode did not work.')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-5">
      <form onSubmit={submit} className="panel w-full max-w-sm rounded-3xl border border-line bg-surface p-7 sm:p-9">
        <div className="mb-7 aspect-[16/7] w-full overflow-hidden rounded-2xl bg-cream relative">
          <div className="absolute inset-0 bg-linear-to-br from-sage/25 via-blush/25 to-gold/20" aria-hidden="true" />
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="font-display text-2xl text-sage-dark/70">Our table</p>
          </div>
        </div>
        <h1 className="font-display text-3xl leading-tight">Py &amp; Carl's Eating Log</h1>
        <p className="text-muted mt-2 mb-6">Enter the shared passcode to open the journal.</p>
        <label htmlFor="passcode" className="block text-[15px] font-medium mb-1">Passcode</label>
        <input
          id="passcode" type="password" autoFocus autoComplete="current-password"
          className="w-full border border-line bg-surface px-4 py-3 text-base rounded-xl focus:border-sage-dark"
          value={code} onChange={(e) => setCode(e.target.value)}
          aria-invalid={!!error} aria-describedby={error ? 'passcode-error' : undefined}
        />
        {error && <p id="passcode-error" role="alert" className="text-[15px] mt-2 border-l-2 border-gold pl-2">{error}</p>}
        {!JOURNAL_EMAIL && <p role="alert" className="text-[15px] mt-2 border-l-2 border-gold pl-2">Journal sign-in is not configured yet.</p>}
        <button type="submit" disabled={busy} className="mt-6 w-full px-5 py-3 bg-sage-dark text-white font-medium rounded-xl hover:bg-ink disabled:opacity-60">
          {busy ? 'Opening…' : 'Open journal'}
        </button>
      </form>
    </div>
  )
}
