import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Book } from '../app/(frontend)/_components/guide/book'
import { amend } from '../lib/guide/amend'
import {
  apply,
  comparison,
  createProject,
  editDocument,
  facts,
  importProject,
  latestPlan,
  projectSchema,
  record,
  rename,
  ticket,
  type Project,
} from '../lib/guide/project'
import { type ResponseRecord, type Turn } from '../lib/guide/contracts'
import { type ProjectRepository } from '../lib/guide/repository'
import { guide } from '../lib/guide/guidance'
import { markdown } from '../lib/guide/brief'
import { buildTurn } from '../lib/guide/turn'
import { answer, cases, firstPlan, fixture } from './fixtures'

test('edited document, multi-attempt history, correction and validated import', async () => {
  const { p, first } = await firstPlan()
  const text = '<b>My own draft</b>\nKeep my terms.'
  const edited = editDocument(p, { ...p.documents[0], text })
  const revision = await answer(edited, { kind: 'result', text: cases.collision })
  const again = await answer(revision, { kind: 'result', text: cases.paid })
  const corrected = await answer(again, { kind: 'result', text: cases.missed, supersedes: 'e3' })
  assert.equal(comparison(corrected).prior?.id, first.id)
  assert.equal(corrected.documents[0].text, text)
  assert.notEqual(corrected.documents.at(-1)?.text, text)
  assert.match(latestPlan(corrected)!.advice.move, /commitment/)
  const context = buildTurn(corrected, ticket(corrected))
  assert.equal(context.previous?.experimentId, first.experimentId)
  assert.doesNotMatch(JSON.stringify(context.earlier), /single hold|same slot/)
  const backup = importProject(JSON.stringify(corrected))
  assert.notEqual(backup.id, corrected.id)
  assert.deepEqual(backup.decisions, JSON.parse(JSON.stringify(corrected.decisions)))
  assert.equal(backup.documents[0].text, text)
  assert.match(markdown(backup), /superseded/)
  assert.match(markdown(backup), /    <b>My own draft/)
  assert.match(markdown(backup), /## Next action/)
  const brief = markdown(backup)
  assert.ok(brief.indexOf('## Next action') < brief.indexOf('## Decision 1'))
  assert.match(brief, /Report \(superseded\)/)
  assert.match(brief, /Test 1 · Replaces entry 3/)
  assert.match(brief.split('## Evidence')[0], /commitment/)
  assert.doesNotMatch(markdown(backup), /undefined|NaN/)
  for (const bad of [
    { ...p, version: 2 },
    { ...p, extra: 'unexpected' },
    { ...p, documents: [] },
    { ...p, decisions: [first] },
    { ...p, evidence: [...p.evidence, p.evidence[0]] },
    { ...revision, evidence: [...p.evidence, { ...revision.evidence.at(-1), experimentId: 'x8' }] },
    { ...p, decisions: [{ ...first, advice: { ...first.advice, sourceIds: ['nonexistent'] } }] },
    { ...p, evidence: [{ ...p.evidence[0], text: 'X'.repeat(2401) }] },
  ])
    assert.throws(() => importProject(JSON.stringify(bad)))
  assert.throws(() => importProject('{'))
  assert.throws(() => importProject(' '.repeat(5_000_001)))
  assert.equal(projectSchema.safeParse(corrected).success, true)
})

test('the brief keeps pasted links, Markdown and HTML inert', () => {
  const note = markdown(
    createProject('[Link](https://fake.invalid) <img src=x> www.made-up.invalid', 'worksheet'),
  )
  assert.doesNotMatch(note, /https:\/\/|www\.|<img|\]\(/)
  assert.match(note, /fake\.invalid/)
  assert.match(note, /&lt;img src=x&gt;/)
})

test('reject a duplicate, a stale edit, an unrecognised response and a different project', async () => {
  const p = createProject('I make slides.', 'live')
  const other = createProject('Project two.', 'live')
  const key = ticket(p)
  const result = await guide(buildTurn(p, key), fixture, new AbortController().signal)
  const first = apply(p, key, result)
  assert.equal(apply(first, key, result), first)
  const newer = rename(p, 'Edited')
  assert.equal(apply(newer, key, result), newer)
  assert.equal(apply(other, key, result), other)
  assert.equal(apply(p, ticket(p), result), p)
  assert.throws(() =>
    apply(p, key, { ...result, advice: { ...result.advice, evidenceIds: ['e9'] } }),
  )
  assert.throws(() => record(first, { kind: 'answer', text: 'Changed', supersedes: 'e9' }))
})

test('compact context preserves original facts, excludes private titles and drafts, respects corrections', async () => {
  const { p } = await firstPlan()
  let work = rename(
    editDocument(p, { ...p.documents[0], text: 'Confidential offer' }),
    'Private title',
  )
  work = record(work, { kind: 'constraint', text: 'Budget £60' })
  work = record(work, { kind: 'constraint', text: 'Budget £10', supersedes: 'e3' })
  for (let i = 0; i < 50; i++) work = record(work, { kind: 'result', text: 'A'.repeat(600) + i })
  const compact = buildTurn(work, ticket(work))
  assert.ok(compact.omitted > 20)
  assert.equal(facts(work).length, 53)
  assert.equal(compact.evidence[0].kind, 'brief')
  assert.ok(compact.evidence.at(-1)?.text.endsWith('49'))
  assert.doesNotMatch(JSON.stringify(compact), /Confidential|Private title|£60/)
  assert.match(JSON.stringify(compact), /£10/)
  assert.ok(JSON.stringify(compact).length < 24000)
})

test('a clarification retains the disputed observation even when constraints fill the context', async () => {
  const { p } = await firstPlan()
  let prior = p
  for (let i = 0; i < 40; i++) prior = record(prior, { kind: 'constraint', text: 'C'.repeat(1500) })
  const conflict = await answer(prior, { kind: 'result', text: cases.conflict })
  const clarified = record(conflict, { kind: 'answer', text: 'We checked the till.' })
  const context = buildTurn(clarified, ticket(clarified))
  assert.ok(context.omitted)
  assert.deepEqual(
    context.evidence.slice(-2).map(e => e.text),
    [cases.conflict, 'We checked the till.'],
  )
  assert.ok(JSON.stringify(context).length < 24000)
})

const repo: ProjectRepository = {
  all: async () => [],
  save: async () => {
    throw new Error()
  },
  remove: async () => {},
}

test('a visitor can set a new prediction and carry an edited draft into the next trial', async () => {
  const { p, first } = await firstPlan()
  const own = editDocument(p, {
    ...p.documents[0],
    text: 'Private details '.repeat(150),
    action: { ...p.documents[0].action!, inputs: 'My private contacts' },
  })
  const prediction = 'Two weekday cancellations are rebooked by 16:00.'
  const revised = amend(
    own,
    'Try two weekday slots.',
    'Players want weekday games.',
    {
      ...first.advice.test!,
      prediction,
      timebox: 'Wednesday afternoon.',
      proceed: 'Both places are booked.',
      who: 'Club members.',
    },
    'The club is only free on Wednesday.',
  )
  const planned = latestPlan(revised)!
  assert.equal(planned.model, 'user')
  assert.equal(planned.advice.test?.prediction, prediction)
  assert.equal(revised.documents[1].text, own.documents[0].text)
  assert.equal(revised.documents[1].action?.purpose, planned.advice.move)
  assert.equal(revised.documents[1].action?.inputs, 'My private contacts')
  assert.equal(revised.documents[1].action?.successCheck, 'Both places are booked.')
  assert.deepEqual(revised.decisions[1], first)
  const again = await answer(revised, { kind: 'result', text: cases.missed })
  assert.equal(comparison(again).prior?.id, planned.id)
  assert.equal(comparison(again).prior?.advice.test?.prediction, prediction)
  assert.equal(projectSchema.safeParse(again).success, true)
  assert.doesNotMatch(JSON.stringify(buildTurn(again, ticket(again))), /Private details/)
})

test('a late provider cannot write to a switched project, repeated clicks start one request', async () => {
  const pending: { turn: Turn; resolve: (value: ResponseRecord) => void }[] = []
  const book = new Book(repo, turn => new Promise(resolve => pending.push({ turn, resolve })))
  await book.load()
  book.start('My first project', 'live')
  const first = book.snapshot().selected
  await book.run()
  assert.equal(pending.length, 1)
  book.select('projects')
  book.start('My next project', 'live')
  const second = book.snapshot().selected
  assert.notEqual(first, second)
  pending[0].resolve(await guide(pending[0].turn, fixture, new AbortController().signal))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(book.snapshot().busy, true)
  assert.equal(book.snapshot().items[1].project.decisions.length, 0)
  pending[1].resolve(await guide(pending[1].turn, fixture, new AbortController().signal))
  await new Promise(resolve => setImmediate(resolve))
  const work = book.snapshot().items[0].project
  assert.match(work.decisions[0].advice.frame.goal, /next project/)
  book.save()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(book.snapshot().items[0].save, 'failed')
  assert.equal(book.snapshot().items[0].project, work)
})

test('failed live turns stay pending with original work until explicit worksheet selection', async () => {
  const saved: Project[] = []
  const book = new Book(
    {
      ...repo,
      save: async p => {
        saved.push(p)
      },
    },
    async () => {
      throw new Error('sensitive')
    },
  )
  await book.load()
  book.start('A ceramic studio.', 'live')
  await new Promise(resolve => setImmediate(resolve))
  assert.doesNotMatch(book.snapshot().error, /sensitive/)
  assert.equal(book.snapshot().items[0].project.mode, 'live')
  assert.equal(saved.length, 0)
  await book.run(undefined, 'worksheet')
  const item = book.snapshot().items[0]
  assert.equal(item.project.mode, 'worksheet')
  assert.match(item.project.decisions[0].advice.frame.goal, /ceramic/)
  book.save()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(saved.length, 1)
})
