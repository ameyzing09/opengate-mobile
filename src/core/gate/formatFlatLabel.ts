export function formatFlatLabel(wing: string | undefined, flatNumber: string): string {
  const wingLabel = wing?.trim()
  if (wingLabel) {
    return `${wingLabel}-${flatNumber}`
  }
  return flatNumber
}