export type Workload = {
  casesPerWeek: number
  currentMinutes: number
  proposedMinutes: number
  extraMinutes: number
  exceptionPercent: number
  exceptionMinutes: number
}

// A time observed during the pilot must not replace the original estimate.
export function proposedWorkload(entries: readonly { kind: string; text: string }[]) {
  const scope = entries.filter(e => ['brief', 'constraint', 'answer'].includes(e.kind))
  for (const entry of [...scope].reverse()) {
    const complete = extractWorkload(entry.text)
    if (complete) return complete
  }
  return extractWorkload(scope.map(e => e.text).join(' '))
}

export function savings(w: Workload) {
  if (
    Object.values(w).some(n => !Number.isFinite(n) || n < 0 || n > 1_000_000) ||
    !Number.isInteger(w.casesPerWeek) ||
    w.exceptionPercent > 100
  ) {
    throw new RangeError('Invalid units')
  }
  const before = w.casesPerWeek * w.currentMinutes
  const proposed = w.casesPerWeek * w.proposedMinutes
  const review = w.casesPerWeek * (w.extraMinutes + (w.exceptionPercent / 100) * w.exceptionMinutes)
  return {
    currentHours: before / 60,
    proposedHours: proposed / 60,
    grossHours: (before - proposed) / 60,
    reviewHours: review / 60,
    netHours: (before - proposed - review) / 60,
  }
}

const numbers = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
]
export function extractWorkload(text: string): Workload | undefined {
  const cleaned = text
    .toLowerCase()
    .replace(/\b[a-z]+\b/g, word => (numbers.includes(word) ? String(numbers.indexOf(word)) : word))
  const weekly = cleaned.match(
    /\b(\d{1,6})\s+(?:[\p{L}-]+\s+){0,5}(?:per week|a week|each week|weekly|\/week|nedeljno)\b/u,
  )
  const durations = [
    ...cleaned.matchAll(/\b(\d{1,4}(?:\.\d+)?)\s*[-– ]?\s*(?:min|minutes?|mins|minuta|minut)\b/g),
  ]
  if (!weekly || durations.length !== 2) return
  const [first, second] = durations.map(match => Number(match[1]))
  const reversed = /instead of|down from|rather than/.test(
    cleaned.slice(durations[0].index, durations[1].index),
  )
  return {
    casesPerWeek: Number(weekly[1]),
    currentMinutes: reversed ? second : first,
    proposedMinutes: reversed ? first : second,
    extraMinutes: 0,
    exceptionPercent: 0,
    exceptionMinutes: 0,
  }
}

export const formatNumber = (n: number) => Number(n.toFixed(2)).toString()

export function estimateText(w: Workload) {
  const result = savings(w)
  return `Estimate only · ${w.casesPerWeek} cases/week × (${w.currentMinutes} − ${w.proposedMinutes}) min/case ÷ 60 = ${formatNumber(result.grossHours)} hours/week before extra checks and exceptions.`
}

export function contribution(price: number, costs: number[], units: number) {
  if (
    ![price, ...costs, units].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1e8) ||
    costs.length > 20 ||
    units > 1e6
  )
    throw new RangeError('Use minor currency units')
  // Price and incremental costs are in the same minor currency unit per completion.
  const perCompletion = price - costs.reduce((sum, cost) => sum + cost, 0)
  return { perCompletion, totalBeforeFixedCosts: perCompletion * units }
}
