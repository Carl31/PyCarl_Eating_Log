import { useCallback, useEffect, useRef, useState } from 'react'

interface Props { photos: string[]; index: number; onClose: () => void }
const ctl = 'absolute text-white text-4xl w-12 h-12 flex items-center justify-center bg-ink/50 hover:bg-ink/80 rounded-full'

export default function Lightbox({ photos, index, onClose }: Props) {
  const [i, setI] = useState(index)
  const startX = useRef(0)
  const go = useCallback((d: number) => setI((v) => (v + d + photos.length) % photos.length), [photos.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  return (
    <div
      role="dialog" aria-modal="true" aria-label="Photo viewer"
      className="backdrop fixed inset-0 z-50 bg-ink/90 flex items-center justify-center p-4"
      onClick={onClose}
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - startX.current
        if (Math.abs(dx) > 50 && photos.length > 1) go(dx < 0 ? 1 : -1)
      }}
    >
      <img key={i} src={photos[i]} alt={`Photo ${i + 1} of ${photos.length}`} className="swap max-h-[88vh] max-w-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
      <button autoFocus className={`${ctl} top-4 right-4`} onClick={onClose} aria-label="Close">×</button>
      {photos.length > 1 && (
        <>
          <button className={`${ctl} left-3 top-1/2 -translate-y-1/2`} onClick={(e) => { e.stopPropagation(); go(-1) }} aria-label="Previous photo">‹</button>
          <button className={`${ctl} right-3 top-1/2 -translate-y-1/2`} onClick={(e) => { e.stopPropagation(); go(1) }} aria-label="Next photo">›</button>
        </>
      )}
    </div>
  )
}
