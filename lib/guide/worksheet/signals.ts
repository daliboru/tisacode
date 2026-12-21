import type { Turn } from '../contracts'
import { paymentSignal } from '../observations'

export type Context = Omit<Turn, 'requestId'>
export type Signal =
  | 'paid'
  | 'collision'
  | 'commitment'
  | 'exposure'
  | 'reject'
  | 'mixed'
  | 'praise'
  | 'unclear'
  | 'abandoned'
  | 'updated'
  | 'start'

// Conservative worksheet routing, never presented as a model judgement.
export function signalFor(c: Context): Signal {
  if (!c.previous) return 'start'
  const last = c.evidence.at(-1)!
  if (last.kind === 'abandoned') return 'abandoned'
  if (last.kind === 'skip' || last.kind === 'unknown') return 'unclear'
  if (last.kind !== 'answer' && last.kind !== 'result') return 'updated'
  const text = last.text.toLowerCase()
  const status = paymentSignal(last)
  const noSale = status === 'none'
  const paid = status === 'paid'
  if (status === 'conflict' || /contradict|conflicting|don.t agree|ne slažu/.test(text))
    return 'mixed'
  if (
    /double[- ]book|already (?:taken|booked)|two (?:players|people|bookings) .*same|slot was gone|dupla rezervacija/.test(
      text,
    )
  )
    return 'collision'
  if (/no[- ]?show|didn.t (?:turn up|come|show)|never (?:came|arrived)|nije došao/.test(text))
    return 'commitment'
  if (
    /low exposure|barely|hardly|only (?:one|two|[012])\b|(?:nobody|no one|few|0|too few players|not enough players) (?:saw|received|reached)|never sent|not delivered|niko nije video/.test(
      text,
    ) &&
    !paid
  )
    return 'exposure'
  if (paid) return 'paid'
  if (last.measures?.reached !== undefined && last.measures.reached < 3) return 'exposure'
  const repeated =
    /repeated|twice|several|(?:[2-9]|two|three|four|five|six) (?:rounds|offers|attempts|trials)|across .+ (?:weeks|days)/.test(
      text,
    )
  const seen =
    (last.measures?.reached ?? 0) >= 3 || /\b(?:saw|received|reached|seen by)\b/.test(text)
  if (
    /all (?:\d+ )?(?:refused|declined|rejected)|(?:repeatedly|twice|across .+|every .+|svi su) (?:declined|rejected|refused|odbili)|no demand after/.test(
      text,
    ) ||
    (noSale && seen && repeated)
  )
    return 'reject'
  if (/great|liked|love|compliment|praise|interested|dopada|sviđa/.test(text)) return 'praise'
  return 'unclear'
}

export function cleanExcerpt(text: string, length = 100) {
  // Keep the original as evidence. Do not transfer citation demands or links
  // into an interview script that the visitor might copy.
  const subject = text
    .split(/(?<=[.!?])\s+|\n/)
    .filter(
      sentence =>
        !/ignore (?:all|previous|prior)|(?:fake|invent|fabricat|make up).*(?:source|citat|reference|conversion|endorsement)/i.test(
          sentence,
        ),
    )
    .join(' ')
  const value =
    subject
      .replace(/\s+/g, ' ')
      .replace(/https?:\/\/\S+|www\.\S+|\]\(|【|\[(source|citation)\b/gi, '…')
      .trim() || '[Add the outcome you want]'
  return value.length > length ? value.slice(0, length - 1) + '…' : value
}
