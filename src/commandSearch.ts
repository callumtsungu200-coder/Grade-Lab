/* Matching for the command palette: every word typed must appear in the
   item, and items whose label starts with the query rank first. */

export interface Searchable {
  label: string
  /** extra words to match on, not shown */
  keywords?: string
}

function norm(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

/** Lower is better; null means no match. */
export function matchScore(item: Searchable, query: string): number | null {
  const q = norm(query).trim()
  if (!q) return 0
  const label = norm(item.label)
  const hay = `${label} ${norm(item.keywords ?? '')}`
  const words = q.split(/\s+/)
  if (!words.every((w) => hay.includes(w))) return null
  if (label.startsWith(q)) return 0
  // Every word starts a word of the label: "exam q" → "Exam questions".
  const starts = label.split(/[^a-z0-9]+/)
  if (words.every((w) => starts.some((s) => s.startsWith(w)))) return 1
  if (label.includes(q)) return 2
  return 3
}

/** Matching items, best first; ties keep their original order. */
export function searchItems<T extends Searchable>(items: T[], query: string, limit = Infinity): T[] {
  const scored: { item: T; score: number; i: number }[] = []
  items.forEach((item, i) => {
    const score = matchScore(item, query)
    if (score !== null) scored.push({ item, score, i })
  })
  scored.sort((a, b) => a.score - b.score || a.i - b.i)
  return scored.slice(0, limit).map((s) => s.item)
}
