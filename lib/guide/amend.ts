import { testSchema, type Experiment } from './contracts'
import { apply, facts, latestPlan, pending, record, ticket, type Project } from './project'

// A visitor can set the terms of a test without sharing anything. Keep a new
// decision, an immutable baseline and a separate copy of their working draft.
export function amend(
  p: Project,
  move: string,
  assumption: string,
  test: Experiment,
  reason: string,
): Project {
  const previous = latestPlan(p)
  if (!previous?.advice.test || pending(p) || previous.id !== p.decisions.at(-1)?.id) {
    throw new Error('There is no current test to edit')
  }
  const a = previous.advice
  const doc = p.documents.at(-1)!
  const action = doc.action && { ...doc.action }
  if (action) {
    // Follow the test when these fields mirror it. Preserve any independent edits.
    if (action.purpose === a.move) action.purpose = move.trim()
    if (action.inputs === a.test!.who) action.inputs = test.who
    if (action.successCheck === a.test!.proceed) action.successCheck = test.proceed
  }
  const next = record(p, { kind: 'constraint', text: reason.trim() })
  const expected = ticket(next)
  const selected = facts(next)
    .filter(e => a.evidenceIds.includes(e.id))
    .slice(-7)
  const revised = apply(next, expected, {
    requestId: expected.requestId,
    model: 'user',
    prompt: 'manual-edit-1',
    knowledge: previous.knowledge,
    advice: {
      ...a,
      kind: 'revise',
      verdict: 'change',
      move: move.trim(),
      frame: { ...a.frame, assumption: assumption.trim() },
      evidenceIds: [...selected, next.evidence.at(-1)!].map(e => e.id),
      sourceIds: [],
      test: testSchema.parse(test),
      rationale: reason.trim(),
      changed: reason.trim(),
      stillOpen: a.frame.unknown,
      action,
    },
  })
  const copy = revised.documents.at(-1)!
  revised.documents[revised.documents.length - 1] = { ...copy, title: doc.title, text: doc.text }
  return revised
}
