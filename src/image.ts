export const ACCEPT = 'image/jpeg,image/png,image/webp'

// Resize and compress on upload so many photos fit comfortably in storage.
async function toPhoto(file: File, max = 1600, quality = 0.82): Promise<string> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c.toDataURL('image/jpeg', quality)
}

export async function toPhotos(files: FileList | null): Promise<string[]> {
  const ok = Array.from(files ?? []).filter((f) => ACCEPT.split(',').includes(f.type))
  return Promise.all(ok.map((f) => toPhoto(f)))
}
