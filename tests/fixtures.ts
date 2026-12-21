import { type Advice } from '../lib/guide/contracts'
import { guide, type Provider } from '../lib/guide/guidance'
import {
  apply,
  createProject,
  latestPlan,
  record,
  ticket,
  type Entry,
  type Project,
} from '../lib/guide/project'
import { buildTurn } from '../lib/guide/turn'
import { sampleAccess, sampleIdea, worksheetAdvice } from '../lib/guide/worksheet'

export const freight =
  'A dispatcher checks 150 delivery slips a week at eight minutes each. We want a two-minute process.'
export const retention = 'Learners finish the first lesson but rarely return.'
export const serbian = 'Želim da pokrenem nešto sa domaćim kolačima, ali ne znam kako.'
export const cases = {
  paid: 'One paid booking, the player turned up.',
  collision: 'We double booked it and two players turned up.',
  missed: 'They accepted but it was a no-show.',
  low: 'Only one player saw it before the slot expired.',
  praise: 'They all liked it. Nobody paid.',
  stop: 'All 25 eligible players saw the offers over three rounds. Nobody paid.',
  conflict: 'We had one paid booking and zero payments.',
}

// Inject a deterministic exercise through exactly the provider boundary used by live turns.
export const fixture: Provider = {
  model: 'synthetic',
  async generate(input) {
    return { advice: worksheetAdvice(input) }
  },
}

export async function answer(project: Project, entry?: Entry) {
  const p = entry ? record(project, entry) : project
  const key = ticket(p)
  const result = await guide(buildTurn(p, key), fixture, new AbortController().signal)
  return apply(p, key, result)
}

export function current(p: Project): Advice {
  return p.decisions.at(-1)!.advice
}

export async function firstPlan() {
  const question = await answer(createProject(sampleIdea, 'live'))
  const p = await answer(question, { kind: 'answer', text: sampleAccess })
  return { p, first: latestPlan(p)! }
}
