import { turnSchema, type Turn } from './contracts'
import { brief, comparison, facts, initialQuestions, type Project, type Ticket } from './project'

export function isSerbian(text: string) {
  return /[čćđšž]|\b(zelim|hoću|hocu|ideja|imam|htela|hteo|pokrenem|uradim|ljudi|niko|mogu|novac|znam|biznis|prodajem|kupci)\b/i.test(
    text,
  )
}

// Keep exact source text in the project. Give the provider the latest evidence,
// brief and constraints first. Exclude project names, project IDs and private drafts.
export function buildTurn(p: Project, expected: Ticket): Turn {
  const entries = facts(p)
  const { prior, observed } = comparison(p)
  const idea = brief(p)
  const last = entries.at(-1)!
  const selected = new Set<string>()
  let remaining = 12000
  const newest = [...entries].reverse()
  // A clarifying answer is only useful with the report it refers to.
  for (const item of [
    idea,
    last,
    ...(observed ? [observed] : []),
    ...newest.filter(e => e.kind === 'constraint'),
    ...newest,
  ]) {
    const cost = item.text.length + (item.question?.length ?? 0) + (item.measures ? 200 : 0)
    if (!selected.has(item.id) && cost <= remaining && selected.size < 32) {
      selected.add(item.id)
      remaining -= cost
    }
  }
  const activeIds = new Set(entries.map(e => e.id))
  const earlier = p.decisions
    .filter(
      d =>
        d !== prior &&
        d.advice.kind !== 'clarify' &&
        d.advice.evidenceIds.every(id => activeIds.has(id)),
    )
    .slice(-4)
    .flatMap(({ advice: a }) =>
      a.kind === 'clarify'
        ? []
        : [(a.move + (a.kind === 'revise' ? ' — ' + a.changed : '')).slice(0, 380)],
    )
  const questions = initialQuestions(p)
  return turnSchema.parse({
    requestId: expected.requestId,
    questions,
    earlier,
    previous: prior && {
      move: prior.advice.move,
      assumption: prior.advice.frame.assumption,
      experimentId: prior.experimentId,
      test: prior.advice.test,
    },
    evidence: entries
      .filter(e => selected.has(e.id))
      .map(e => ({
        id: e.id,
        kind: e.kind,
        text: e.text,
        question: e.question,
        measures: e.measures,
        supersedes: e.supersedes,
        experimentId: e.experimentId,
      })),
    omitted: entries.length - selected.size,
    force: last.kind === 'skip' || (!prior && questions.length >= 3),
    language: isSerbian(idea.text) ? 'sr-Latn' : 'auto',
  })
}
