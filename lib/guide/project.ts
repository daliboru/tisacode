import { z } from 'zod'
import {
  actionSchema,
  evidenceSchema,
  modes,
  responseSchema,
  type Evidence,
  type Mode,
  type Plan,
  type ResponseRecord,
} from './contracts'
import { sourceFor } from './notes'

const date = z.string().datetime()
const decisionSchema = responseSchema.extend({
  id: z.string(),
  at: date,
  through: z.number().int().positive(),
  supersedes: z.string().optional(),
  experimentId: z.string().optional(),
})
export type Decision = z.infer<typeof decisionSchema>
export type PlanDecision = Decision & { advice: Plan }

// An editable copy always lives separately from the immutable recommendation.
const documentSchema = z
  .object({
    id: z.string(),
    decisionId: z.string(),
    updatedAt: date,
    title: z.string().max(140),
    text: z.string().max(6000),
    action: actionSchema.nullable(),
  })
  .strict()
export type Deliverable = z.infer<typeof documentSchema>
const recordSchema = z
  .object({
    version: z.literal(1),
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(100),
    mode: z.enum(modes),
    revision: z.number().int().nonnegative().safe(),
    createdAt: date,
    updatedAt: date,
    evidence: z.array(evidenceSchema).min(1).max(500),
    decisions: z.array(decisionSchema).max(500),
    documents: z.array(documentSchema).max(500),
  })
  .strict()
export type Project = z.infer<typeof recordSchema>

export function facts(project: Pick<Project, 'evidence'>) {
  const replaced = new Set(project.evidence.map(e => e.supersedes))
  return project.evidence.filter(e => !replaced.has(e.id))
}
export function brief(p: Project) {
  return facts(p).find(e => e.kind === 'brief')!
}
export function latestPlan(p: Pick<Project, 'decisions'>) {
  return p.decisions.findLast((d): d is PlanDecision => d.advice.kind !== 'clarify')
}
export function pending(p: Project) {
  return (p.decisions.at(-1)?.through ?? 0) < p.evidence.length
}
export function initialQuestions(p: Project) {
  const first = p.decisions.findIndex(d => d.advice.kind !== 'clarify')
  return p.decisions
    .slice(0, first === -1 ? undefined : first)
    .flatMap(d => (d.advice.kind === 'clarify' ? [d.advice.question] : []))
}

// Give corrections of older observations their original comparison, even after
// the next experiment has started. Later clarifications retain that association.
export function comparison(p: Project, through = p.evidence.length) {
  const entries = p.evidence.slice(0, through)
  const plans = p.decisions.filter(d => d.through < through)
  const prior = latestPlan({ decisions: plans })
  const changes = facts({ evidence: entries }).filter(
    e => Number(e.id.slice(1)) > (prior?.through ?? 0),
  )
  const observed = changes.findLast(e => e.kind === 'result' || e.kind === 'abandoned')
  const original = observed?.experimentId
    ? (plans.find(d => d.experimentId === observed.experimentId) as PlanDecision | undefined)
    : prior
  return { prior: original, observed, changes }
}

const defaultName = (text: string) => text.trim().replace(/\s+/g, ' ').slice(0, 68).trim()

export function createProject(text: string, mode: Mode): Project {
  const at = new Date().toISOString()
  const idea = text.trim()
  return recordSchema.parse({
    version: 1,
    id: crypto.randomUUID(),
    mode,
    name: defaultName(idea),
    revision: 0,
    createdAt: at,
    updatedAt: at,
    evidence: [
      {
        id: 'e1',
        kind: 'brief',
        text: idea,
        at,
        origin: mode === 'sample' ? 'sample' : 'user',
      },
    ],
    decisions: [],
    documents: [],
  })
}

function update(p: Project, change: Partial<Project>, at = new Date().toISOString()): Project {
  return { ...p, ...change, revision: p.revision + 1, updatedAt: at }
}

export function rename(p: Project, name: string) {
  return update(p, { name: recordSchema.shape.name.parse(name) })
}

export function switchMode(p: Project, mode: 'worksheet' | 'live') {
  if (p.mode === 'sample') throw new Error('Samples stay separate')
  return update(p, { mode })
}

export function editDocument(p: Project, doc: Deliverable) {
  const updatedAt = new Date().toISOString()
  const documents = p.documents.map(d =>
    d.id !== doc.id
      ? d
      : documentSchema.parse({
          ...doc,
          decisionId: d.decisionId,
          updatedAt,
        }),
  )
  return update(p, { documents }, updatedAt)
}

export type Entry = Pick<Evidence, 'kind' | 'text' | 'supersedes' | 'measures'>

function validCorrection(before: Evidence, kind: Evidence['kind']) {
  return before.kind === kind || (before.kind === 'unknown' && kind === 'answer')
}

export function record(p: Project, entry: Entry): Project {
  if (p.evidence.length >= 500) throw new Error('Full project')
  if (entry.measures && entry.kind !== 'result') throw new Error('Only results have observations')
  const old = facts(p).find(e => e.id === entry.supersedes)
  if (
    (entry.supersedes && !old) ||
    (old && !validCorrection(old, entry.kind)) ||
    (entry.kind === 'brief' && !old)
  )
    throw new Error('Invalid correction')
  const last = p.decisions.at(-1)?.advice
  const attempt = entry.kind === 'result' || entry.kind === 'abandoned'
  const experimentId = old?.experimentId ?? (attempt ? latestPlan(p)?.experimentId : undefined)
  if (attempt && !experimentId) throw new Error('No active experiment')
  const question = old?.question ?? (!old && last?.kind === 'clarify' ? last.question : undefined)
  const at = new Date().toISOString()
  const evidence = evidenceSchema.parse({
    ...entry,
    text: entry.text.trim(),
    question,
    experimentId,
    id: `e${p.evidence.length + 1}`,
    at,
    origin: p.mode === 'sample' ? 'sample' : 'user',
  })
  const name =
    old?.kind === 'brief' && p.name === defaultName(old.text) ? defaultName(entry.text) : p.name
  return update(p, { name, evidence: [...p.evidence, evidence] }, at)
}

export type Ticket = { projectId: string; revision: number; requestId: string }
export function ticket(p: Project): Ticket {
  return { projectId: p.id, revision: p.revision, requestId: crypto.randomUUID() }
}

export function apply(p: Project, expected: Ticket, raw: ResponseRecord): Project {
  if (
    p.id !== expected.projectId ||
    p.revision !== expected.revision ||
    raw.requestId !== expected.requestId ||
    !pending(p) ||
    p.decisions.some(d => d.requestId === expected.requestId)
  )
    return p
  const response = responseSchema.parse(raw)
  const { advice } = response
  const previous = latestPlan(p)
  const activeIds = new Set(facts(p).map(e => e.id))
  if (
    advice.evidenceIds.some(id => !activeIds.has(id)) ||
    advice.sourceIds.some(id => !sourceFor(id)) ||
    (advice.kind === 'clarify' && p.evidence.at(-1)?.kind === 'skip') ||
    (advice.kind !== 'clarify' && !advice.test && advice.action) ||
    (advice.kind === 'revise' && (advice.verdict === 'stop') !== !advice.test) ||
    (advice.kind === 'clarify' && !previous && initialQuestions(p).length >= 3) ||
    (advice.kind === 'recommend' && previous) ||
    (advice.kind === 'revise' && !previous)
  )
    throw new Error('Misaligned advice')
  const seq = p.decisions.length + 1
  const at = new Date().toISOString()
  const decision: Decision = {
    ...response,
    id: `d${seq}`,
    at,
    through: p.evidence.length,
    supersedes: p.decisions.at(-1)?.id,
    experimentId: advice.kind !== 'clarify' && advice.test ? `x${seq}` : undefined,
  }
  const documents =
    advice.kind === 'clarify'
      ? p.documents
      : [
          ...p.documents,
          {
            ...advice.draft,
            id: `a${seq}`,
            decisionId: decision.id,
            updatedAt: at,
            action: advice.action,
          },
        ]
  return update(p, { decisions: [...p.decisions, decision], documents }, at)
}

export const maxBackupBytes = 5_000_000

// IDs are scoped to a project. Validate all edges as they existed at the time,
// not just the last response. Never trust URLs, HTML or executable data in a backup.
export const projectSchema = recordSchema.refine(p => {
  const active = new Map<string, Evidence>()
  const experiments = new Set<string>()
  const requests = new Set<string>()
  let index = 0
  let planCount = 0
  let through = 0
  for (const [i, e] of p.evidence.entries()) {
    if (
      !e.text.trim() ||
      (e.measures && e.kind !== 'result') ||
      e.id !== `e${i + 1}` ||
      (i === 0 && e.kind !== 'brief') ||
      (i > 0 && e.kind === 'brief' && !e.supersedes) ||
      (e.origin === 'sample') !== (p.mode === 'sample')
    )
      return false
    if (e.supersedes) {
      const before = active.get(e.supersedes)
      if (
        !before ||
        !validCorrection(before, e.kind) ||
        before.experimentId !== e.experimentId ||
        before.question !== e.question
      )
        return false
      active.delete(e.supersedes)
    }
    if (
      (e.kind === 'result' || e.kind === 'abandoned') !== Boolean(e.experimentId) ||
      (e.experimentId && !experiments.has(e.experimentId))
    )
      return false
    active.set(e.id, e)
    const d = p.decisions[index]
    if (!d || d.through !== i + 1) continue
    const seq = index + 1
    const a = d.advice
    if (
      d.id !== `d${seq}` ||
      requests.has(d.requestId) ||
      d.through <= through ||
      d.supersedes !== p.decisions[index - 1]?.id ||
      a.evidenceIds.some(id => !active.has(id)) ||
      a.sourceIds.some(id => !sourceFor(id)) ||
      (a.kind === 'clarify' && !planCount && seq > 3) ||
      (a.kind === 'clarify' && e.kind === 'skip') ||
      (a.kind === 'revise' && (a.verdict === 'stop') !== !a.test)
    )
      return false
    if (d.experimentId !== (a.kind !== 'clarify' && a.test ? `x${seq}` : undefined)) return false
    if (d.experimentId) experiments.add(d.experimentId)
    if (a.kind !== 'clarify') {
      if ((a.kind === 'recommend') !== (planCount === 0)) return false
      const doc = p.documents[planCount++]
      if (doc?.decisionId !== d.id || doc.id !== `a${seq}` || (!a.test && (a.action || doc.action)))
        return false
    }
    index++
    through = d.through
    requests.add(d.requestId)
  }
  return index === p.decisions.length && planCount === p.documents.length
}, 'Broken project history')

export function importProject(json: string): Project {
  if (new TextEncoder().encode(json).length > maxBackupBytes) throw new Error('Backup too large')
  const p = projectSchema.parse(JSON.parse(json))
  // Always fork. A backup cannot overwrite a local project, even with a matching ID.
  return { ...p, id: crypto.randomUUID(), revision: 0 }
}
