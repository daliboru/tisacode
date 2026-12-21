import { z } from 'zod'

export const risks = [
  'reach',
  'value',
  'usability',
  'feasibility',
  'economics',
  'operations',
  'evidence',
] as const
export type Risk = (typeof risks)[number]
export const modes = ['live', 'worksheet', 'sample'] as const
export type Mode = (typeof modes)[number]
export type Stage = 'understand' | 'choose' | 'learn'

const line = (limit: number) => z.string().min(1).max(limit)
export const evidenceId = z.string().regex(/^e[1-9]\d{0,3}$/)
const sourceId = z.string().regex(/^[a-z-]{2,40}$/)
const count = z.number().int().min(0).max(1_000_000_000)
export const measuresSchema = z
  .object({
    date: z.string().date().optional(),
    reached: count.optional(),
    paid: count.optional(),
    amount: line(60).optional(),
  })
  .strict()
export type Measures = z.infer<typeof measuresSchema>

const observation = z
  .object({
    id: evidenceId,
    kind: z.enum(['brief', 'constraint', 'answer', 'unknown', 'skip', 'result', 'abandoned']),
    text: line(2400),
    measures: measuresSchema.optional(),
    question: line(280).optional(),
    supersedes: evidenceId.optional(),
    experimentId: z
      .string()
      .regex(/^x[1-9]\d{0,3}$/)
      .optional(),
  })
  .strict()
export const evidenceSchema = observation.extend({
  at: z.string().datetime(),
  origin: z.enum(['user', 'sample']),
})
export type Evidence = z.infer<typeof evidenceSchema>

const frame = z
  .object({
    goal: line(200),
    assumption: line(240),
    unknown: line(240),
    insight: line(420),
    risk: z.enum(risks),
    affected: line(160),
    decider: line(160),
    workaround: line(200),
  })
  .strict()
export type Frame = z.infer<typeof frame>

export const testSchema = z
  .object({
    prediction: line(300),
    who: line(200),
    steps: z.array(line(300)).min(1).max(5),
    measure: line(280),
    timebox: line(120),
    proceed: line(240),
    change: line(240),
    stop: line(240),
    inconclusive: line(240),
  })
  .strict()
export type Experiment = z.infer<typeof testSchema>

// Draft only. Neither this contract nor model output can grant permission.
export const actionSchema = z
  .object({
    purpose: line(400),
    inputs: line(500),
    output: line(400),
    successCheck: line(400),
    permission: line(400),
  })
  .strict()
export type ProposedAction = z.infer<typeof actionSchema>

const basis = {
  frame,
  evidenceIds: z.array(evidenceId).min(1).max(8),
  sourceIds: z.array(sourceId).max(3),
}
export const clarification = z
  .object({
    kind: z.literal('clarify'),
    ...basis,
    question: line(280),
  })
  .strict()
const move = {
  ...basis,
  move: line(180),
  rationale: line(500),
  alternative: line(360),
  objection: line(320),
  reverseIf: line(320),
  test: testSchema.nullable(),
  draft: z.object({ title: line(100), text: line(1800) }).strict(),
  action: actionSchema.nullable(),
}
const revision = z
  .object({
    kind: z.literal('revise'),
    ...move,
    verdict: z.enum(['continue', 'change', 'stop', 'inconclusive']),
    changed: line(400),
    stillOpen: line(300),
  })
  .strict()
const recommendation = z.object({ kind: z.literal('recommend'), ...move }).strict()
export const adviceSchema = z.discriminatedUnion('kind', [clarification, recommendation, revision])
// Structured Outputs expects an object at the root, with unions nested inside it.
export const outputSchema = z.object({ advice: adviceSchema }).strict()
export type Advice = z.infer<typeof adviceSchema>
export type Plan = Exclude<Advice, { kind: 'clarify' }>

export const turnSchema = z
  .object({
    requestId: z.string().uuid(),
    evidence: z.array(observation).min(1).max(32),
    previous: z
      .object({
        move: line(180),
        assumption: line(240),
        experimentId: observation.shape.experimentId,
        test: testSchema.nullable(),
      })
      .strict()
      .optional(),
    earlier: z.array(line(380)).max(4),
    omitted: z.number().int().min(0).max(1000),
    questions: z.array(line(280)).max(3),
    force: z.boolean(),
    language: z.enum(['sr-Latn', 'auto']),
  })
  .strict()
export type Turn = z.infer<typeof turnSchema>

export const providerIdSchema = z.enum(['openai', 'deepseek'])
export type ProviderId = z.infer<typeof providerIdSchema>

export const responseSchema = z
  .object({
    requestId: z.string().uuid(),
    advice: adviceSchema,
    // Worksheets, user edits and earlier v1 backups have no live provider.
    provider: providerIdSchema.optional(),
    model: line(100),
    prompt: line(64),
    knowledge: line(64),
  })
  .strict()
export type ResponseRecord = z.infer<typeof responseSchema>
