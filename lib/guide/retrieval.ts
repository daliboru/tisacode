import type { Risk, Stage, Turn } from './contracts'
import { notes, type Note } from './notes'

export type Query = { stage: Stage; risk: Risk; text: string }
export type Retrieve = (query: Query) => readonly Note[]

function words(text: string) {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}]+)?/gu) ?? [])
}

export const retrieve: Retrieve = ({ stage, risk, text }) => {
  const terms = words(text)
  return notes
    .filter(note => note.stages.includes(stage))
    .map(note => {
      const hits = [...words(note.trigger)].filter(term => terms.has(term)).length
      const fit = note.risks.includes(risk)
      // Only bring in a case study or specialised engineering method on a text match.
      const specific = note.source.kind === 'case' || note.id === 'behaviour-test'
      const score = specific && !hits ? 0 : Math.min(hits, 4) * 2 + (fit ? 3 : 0)
      return { note, score }
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(item => item.note)
}

export function queryFor(turn: Turn): Query {
  const last = turn.evidence.at(-1)!
  const stage = turn.previous
    ? 'learn'
    : turn.force || turn.questions.length
      ? 'choose'
      : 'understand'
  const text = turn.evidence.map(e => e.text).join(' ')
  const focus = turn.previous ? last.text : text
  let risk: Risk = 'value'
  if (/double.book|hold|slips|minute|dispatcher|manual process|operati|ručno|minuta/i.test(focus))
    risk = 'operations'
  else if (/low exposure|nobody saw|reach|channel|waitlist|club|audience|klub/i.test(focus))
    risk = 'reach'
  else if (/paid|price|cost|margin|platio|cena/i.test(focus)) risk = 'economics'
  else if (/lesson|paywall|return|drop.off|lekcij/i.test(focus)) risk = 'usability'
  else if (/deadline|bug|technical|software|integration|failure|rok\b/i.test(focus))
    risk = 'feasibility'
  else if (turn.previous) risk = 'evidence'
  return { stage, risk, text: turn.previous ? focus + ' ' + turn.previous.move : text }
}
