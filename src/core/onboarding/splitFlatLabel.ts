export function splitFlatLabel(flatLabel: string): { wing: string; flatNumber: string } | null {
  const dash = flatLabel.indexOf('-')
  if (dash <= 0 || dash === flatLabel.length - 1) {
    return null
  }
  return {
    wing: flatLabel.slice(0, dash),
    flatNumber: flatLabel.slice(dash + 1),
  }
}