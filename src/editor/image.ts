import { useEffect, useState } from 'react'

export function validSize(width: number, height: number) {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0 &&
    width <= 8192 &&
    height <= 8192 &&
    width * height <= 16_000_000
  )
}

// Bound the decoded surface before handing compressed data to the browser. The
// browser still has to decode the complete image before it can become a map.
export function imageSize(buffer: ArrayBuffer, type: string) {
  const data = new DataView(buffer)
  const length = data.byteLength
  if (
    type === 'image/png' &&
    length >= 33 &&
    data.getUint32(0) === 0x89504e47 &&
    data.getUint32(4) === 0x0d0a1a0a &&
    data.getUint32(8) === 13 &&
    data.getUint32(12) === 0x49484452
  ) {
    const width = data.getUint32(16)
    const height = data.getUint32(20)
    if (!validSize(width, height)) return null
    for (let i = 33; i + 12 <= length; i += data.getUint32(i) + 12) {
      const chunk = data.getUint32(i + 4)
      if (chunk === 0x6163544c) return null // acTL: animated PNG
      if (chunk === 0x49444154) return { width, height } // IDAT
    }
  }
  if (type === 'image/jpeg' && length >= 4 && data.getUint16(0) === 0xffd8) {
    let i = 2
    while (i + 4 <= length && data.getUint8(i) === 0xff) {
      while (i < length && data.getUint8(i) === 0xff) i++
      if (i + 3 > length) return null
      const marker = data.getUint8(i++)
      const size = data.getUint16(i)
      if (size < 2 || i + size > length || marker === 0xda) return null
      if (marker >= 0xc0 && marker <= 0xc2 && size >= 8) {
        const width = data.getUint16(i + 5)
        const height = data.getUint16(i + 3)
        return validSize(width, height) ? { width, height } : null
      }
      i += size
    }
  }
  return null
}

export type LocalMap = { file: File; width: number; height: number }

export async function readMap(file: File): Promise<LocalMap | null> {
  if (
    !file.size ||
    file.size > 8 * 1024 * 1024 ||
    !(
      (file.type === 'image/png' && /\.png$/i.test(file.name)) ||
      (file.type === 'image/jpeg' && /\.jpe?g$/i.test(file.name))
    )
  )
    return null
  const size = imageSize(await file.arrayBuffer(), file.type)
  if (!size) return null
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    // EXIF orientation can swap the axes.
    return validSize(width, height) && width * height === size.width * size.height
      ? { file, width, height }
      : null
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function useMapURL(file?: File) {
  const [source, setSource] = useState<{ file: File; url: string }>()
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setSource({ file, url })
    return () => URL.revokeObjectURL(url)
  }, [file])
  return source?.file === file ? source?.url : undefined
}
