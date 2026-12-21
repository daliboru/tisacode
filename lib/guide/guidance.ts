import { z } from 'zod'
import {
  outputSchema,
  responseSchema,
  turnSchema,
  type Advice,
  type ProviderId,
  type Turn,
} from './contracts'
import { estimateText, proposedWorkload } from './estimates'
import { knowledgeVersion, type Note } from './notes'
import { paymentSignal, reportText } from './observations'
import { queryFor, retrieve, type Retrieve } from './retrieval'

export const promptVersion = 'guide-1.1'

export type Generation = {
  context: Omit<Turn, 'requestId'>
  notes: readonly Note[]
  estimate?: string
  repair?: string
}
export interface Provider {
  id?: ProviderId
  model: string
  generate(input: Generation, signal: AbortSignal): Promise<unknown>
}

export class InvalidAdvice extends Error {}
export class InvalidTurn extends Error {}

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  return value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []
}

export function validateAdvice(raw: unknown, { context, notes, estimate }: Generation): Advice {
  const { advice } = outputSchema.parse(raw)
  const { previous, evidence, force, questions } = context
  const newest = evidence.at(-1)!
  if (
    strings(advice).some(
      s => !s.trim() || /https?:\/\/|www\.|\]\(|【|(?:\[source|\[citation)\b/i.test(s),
    )
  ) {
    throw new InvalidAdvice('Use plain text without links, inline citations or blank fields.')
  }
  const sources = new Set(notes.map(note => note.id))
  const ids = new Set(evidence.map(e => e.id))
  if (
    advice.sourceIds.some(id => !sources.has(id)) ||
    advice.evidenceIds.some(id => !ids.has(id)) ||
    !evidence.some(
      e => !['skip', 'unknown'].includes(e.kind) && advice.evidenceIds.includes(e.id),
    ) ||
    (newest.kind !== 'skip' && !advice.evidenceIds.includes(newest.id))
  ) {
    throw new InvalidAdvice(
      'Use supplied IDs only. Cite substantive evidence as well as the newest entry unless it is a skip.',
    )
  }
  const cited = evidence.filter(e => advice.evidenceIds.includes(e.id)).map(reportText)
  const support = [...cited, estimate ?? ''].join(' ').toLowerCase()
  // Proposed targets belong in the test. Treat unsourced statistics and prices
  // in the explanation as a repairable error, even when references look valid.
  const claims = [
    advice.frame.goal,
    advice.frame.insight,
    advice.frame.affected,
    advice.frame.decider,
    advice.frame.workaround,
  ]
  if (advice.kind !== 'clarify')
    claims.push(advice.move, advice.rationale, advice.objection, advice.alternative)
  if (advice.kind === 'revise') claims.push(advice.changed, advice.stillOpen)
  // A worksheet can quote the visitor's own account of research verbatim.
  const narrative = claims
    .filter(claim => !cited.some(s => s.includes(claim)))
    .join(' ')
    .toLowerCase()
  const figures =
    narrative.match(
      /(?:[£$€]\s*\d[\d,.]*\d|\b\d+(?:[.,]\d+)?\s*(?:%|million\b|billion\b|eur\b|gbp\b|usd\b|customers\b|interviews\b|conversions\b)|[£$€]\s*\d)/g,
    ) ?? []
  if (
    figures.some(figure => !support.includes(figure)) ||
    /\b(?:we|i) (?:browsed|searched the web|interviewed|surveyed)|according to (?:our|my) research\b/i.test(
      narrative,
    )
  ) {
    throw new InvalidAdvice(
      'Remove unsupported statistics, prices or claims of research. Propose a way to check them.',
    )
  }
  if (newest.kind === 'result' && advice.kind !== 'clarify') {
    const payment = paymentSignal(newest)
    if (
      payment === 'conflict' &&
      !(force && advice.kind === 'revise' && advice.verdict === 'inconclusive')
    ) {
      throw new InvalidAdvice(
        'Payment counts conflict. Clarify, or propose an inconclusive verification step if forced.',
      )
    }
    const praiseOnly =
      payment === 'unknown' &&
      /\b(praise|compliments?|liked|loved|interested|great)\b/i.test(newest.text)
    if (
      (payment === 'none' || praiseOnly) &&
      advice.kind === 'revise' &&
      /\b(?:one|a|the) (?:player|customer|buyer|client|club) (?:has )?paid\b|\b(?:a sale|payment) (?:was |is )?(?:confirmed|received)\b/i.test(
        advice.changed,
      )
    ) {
      throw new InvalidAdvice('No payment was established. Keep praise separate from sales.')
    }
  }
  if (
    estimate &&
    !evidence.some(e => e.kind === 'result') &&
    /\b(?:you (?:have |already )?saved|you.re saving|observed savings (?:are|were)|we saved) \d/i.test(
      narrative,
    )
  ) {
    throw new InvalidAdvice(
      'Savings are estimated before checks. No observed saving has been reported.',
    )
  }
  if (advice.kind === 'clarify') {
    if (
      force ||
      (!previous && questions.length >= 3) ||
      questions.some(q => q.trim().toLowerCase() === advice.question.trim().toLowerCase()) ||
      (advice.question.match(/[?？]/g) ?? []).length > 1
    ) {
      throw new InvalidAdvice('One new question only. Choose a move now if forced.')
    }
  } else {
    if (
      (advice.kind === 'revise') !== Boolean(previous) ||
      (advice.kind === 'revise' && (advice.verdict === 'stop') !== !advice.test) ||
      (!advice.test && advice.action)
    ) {
      throw new InvalidAdvice(
        'Revise only when there is a prior plan. A stop has no experiment or action.',
      )
    }
  }
  return {
    ...advice,
    sourceIds: [...new Set(advice.sourceIds)].map(id => notes.find(n => n.id === id)!.id),
    evidenceIds: [...new Set(advice.evidenceIds)],
  }
}

export function validateTurn(raw: unknown) {
  const result = turnSchema.safeParse(raw)
  if (!result.success) throw new InvalidTurn()
  const { evidence } = result.data
  const ids = new Set(evidence.map(e => e.id))
  if (
    ids.size !== evidence.length ||
    evidence.filter(e => e.kind === 'brief').length !== 1 ||
    evidence.some(
      e =>
        !e.text.trim() ||
        (e.measures && e.kind !== 'result') ||
        (e.supersedes && ids.has(e.supersedes)),
    ) ||
    JSON.stringify(result.data).length > 24000
  )
    throw new InvalidTurn()
  return result.data
}

export function prepare(turn: Turn, search: Retrieve = retrieve): Generation {
  const { requestId, ...context } = turn
  void requestId
  const workload = proposedWorkload(context.evidence)
  return { context, notes: search(queryFor(turn)), estimate: workload && estimateText(workload) }
}

export async function guide(
  raw: unknown,
  provider: Provider,
  signal: AbortSignal,
  search?: Retrieve,
) {
  const turn = validateTurn(raw)
  const input = prepare(turn, search)
  for (let attempt = 0; attempt < 2; attempt++) {
    signal.throwIfAborted()
    try {
      const output = await provider.generate(input, signal)
      signal.throwIfAborted()
      const advice = validateAdvice(output, input)
      return responseSchema.parse({
        requestId: turn.requestId,
        advice,
        ...(provider.id && { provider: provider.id }),
        model: provider.model,
        prompt: promptVersion,
        knowledge: knowledgeVersion,
      })
    } catch (error) {
      // A schema repair is different from retrying a billed network request.
      if (
        !(
          error instanceof InvalidAdvice ||
          error instanceof z.ZodError ||
          error instanceof SyntaxError
        )
      )
        throw error
      input.repair =
        error instanceof InvalidAdvice
          ? error.message
          : 'The response did not fit the schema. Check lengths and required fields. Return one complete object.'
    }
  }
  throw new InvalidAdvice('Invalid response')
}
