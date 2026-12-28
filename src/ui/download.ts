export function downloadJSON(filename: string, data: unknown) {
  const a = document.createElement('a')
  a.download = filename
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  a.href = url
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  a.click()
}
