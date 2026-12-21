import type { Measures } from './contracts'

type Report = { text: string; measures?: Measures }

export function reportText({ text, measures: m }: Report) {
  if (!m) return text
  const details = [
    m.date,
    m.reached !== undefined && `${m.reached} reached`,
    m.paid !== undefined && `${m.paid} paid`,
    m.amount,
  ].filter(Boolean)
  return details.length ? text + '\n' + details.join(' · ') : text
}

// The optional counters refer to the same people in the same attempt.
// Clarify incompatible signals instead of silently preferring either one.
export function paymentSignal({ text, measures }: Report) {
  const lower = text.toLowerCase()
  const negative =
    /\b(no one|nobody|none|no players?|zero|0|no)\s+(?:actually )?(?:paid|sales?|purchases?|payments?|bookings?)\b|didn.t pay|hasn.t paid|haven.t paid|\bunpaid\b|niko nije platio/.test(
      lower,
    )
  // An intention, a counterfactual or a negated payment is not a receipt.
  const affirmative = lower
    .replace(
      /\b(?:no one|nobody|none|no players?|zero|0|no)\s+(?:actually )?paid\b|niko nije platio/g,
      '',
    )
    .replace(/\b(?:would|could|might|should)(?: have|.ve)? (?:actually )?paid\b/g, '')
    .replace(/\b(?:if|unless|whether)\b[^.!?\n]*?\bpaid\b/g, '')
  const positive =
    /\b(?:(?:one|a|two|three|four|five|[1-9]\d*)\s+(?:(?:players?|customers?|people|members?|clubs?|confirmed|actually|booking|booked and) )?|(?:the )?(?:player|customer|club) )paid\b(?! (?:plan|product|service|subscription|option)\b)|\bpaid for (?:it|the|a)\b|\bpayment received\b|\bje platio\b/.test(
      affirmative,
    )
  const paid = measures?.paid
  const reached = measures?.reached
  const conflict =
    (reached !== undefined && (paid ?? (positive ? 1 : 0)) > reached) ||
    ((negative || paid === 0) && (positive || (paid ?? 0) > 0))
  if (conflict) return 'conflict'
  if (negative || paid === 0) return 'none'
  if (positive || (paid ?? 0) > 0) return 'paid'
  return 'unknown'
}
