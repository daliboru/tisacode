import { test } from 'node:test'
import assert from 'node:assert/strict'
import { notes } from '../lib/guide/notes'
import { retrieve } from '../lib/guide/retrieval'
import { guide, InvalidAdvice, InvalidTurn, prepare, type Provider } from '../lib/guide/guidance'
import { apply, createProject, importProject, record, ticket } from '../lib/guide/project'
import { buildTurn } from '../lib/guide/turn'
import { maxOutputTokens, providerFor } from '../lib/guide/server/providers'
import { cases, firstPlan, fixture, freight, serbian } from './fixtures'

const project = createProject(freight, 'live')
const turn = buildTurn(project, ticket(project))
const signal = new AbortController().signal

test('stage, risk and text select a small, replaceable practice set', async () => {
  assert.equal(new Set(notes.map(n => n.id)).size, notes.length)
  assert.ok(notes.every(n => n.question && n.limit && n.discipline && n.stages.length))
  const delivery = retrieve({
    stage: 'choose',
    risk: 'feasibility',
    text: 'Fixed summit deadline, venue and conference reuse',
  })
  assert.equal(delivery[0].id, 'summit-deadline')
  assert.ok(delivery.length <= 4)
  const cost = retrieve({
    stage: 'learn',
    risk: 'economics',
    text: 'Subscription pricing for voice lessons',
  })
  assert.ok(cost.some(n => n.id === 'speakx-costs'))
  assert.ok(!cost.some(n => n.id === 'summit-deadline'))
  const discovery = retrieve({ stage: 'understand', risk: 'value', text: 'idea' })
  assert.ok(discovery.every(n => n.stages.includes('understand')))
  const response = await guide(turn, fixture, signal, () => [])
  assert.deepEqual(response.advice.sourceIds, [])
})

test('fabricated sources and evidence are rejected, one shape repair can succeed', async () => {
  const valid = await guide(turn, fixture, signal)
  assert.ok(valid.advice.sourceIds.length)
  for (const bad of [
    {},
    { advice: { ...valid.advice, sourceIds: ['bogus'] } },
    { advice: { ...valid.advice, sourceIds: ['summit-deadline'] } },
    { advice: { ...valid.advice, evidenceIds: ['e8'] } },
    { advice: { ...valid.advice, move: 'https://fake.invalid' } },
    { advice: { ...valid.advice, rationale: 'The market is worth £12 million.' } },
    { advice: { ...valid.advice, rationale: 'You saved 15 hours last week.' } },
    { advice: { ...valid.advice, rationale: 'We interviewed 90 customers and 70% bought it.' } },
    { advice: { ...valid.advice, move: ' ' } },
    { advice: { ...valid.advice, move: 'Z'.repeat(300) } },
    { advice: { ...valid.advice, tool: 'send' } },
  ]) {
    let attempts = 0
    const invalid: Provider = {
      model: 'fake',
      async generate() {
        attempts++
        return bad
      },
    }
    await assert.rejects(guide(turn, invalid, signal), InvalidAdvice)
    assert.equal(attempts, 2)
  }
  const repair: Provider = {
    model: 'fake',
    async generate(input) {
      if (!input.repair) return { advice: { ...valid.advice, sourceIds: ['bogus'] } }
      return { advice: valid.advice }
    },
  }
  assert.deepEqual((await guide(turn, repair, signal)).advice.sourceIds, valid.advice.sourceIds)
  await assert.rejects(
    guide({ ...turn, evidence: [...turn.evidence, ...turn.evidence] }, fixture, signal),
    InvalidTurn,
  )
})

test('model proposals cannot turn a compliment into a payment or settle conflicting receipts', async () => {
  const { p } = await firstPlan()
  for (const text of [cases.praise, 'They loved it.', cases.conflict]) {
    const pending = record(p, { kind: 'result', text })
    const request = buildTurn(pending, ticket(pending))
    const { advice } = await guide(request, fixture, signal)
    const invalid: Provider = {
      model: 'synthetic',
      async generate() {
        return {
          advice: {
            ...p.decisions.at(-1)!.advice,
            kind: 'revise',
            evidenceIds: advice.evidenceIds,
            sourceIds: [],
            changed: 'One player paid for the slot.',
            verdict: 'continue',
            stillOpen: 'Would they do it again?',
          },
        }
      },
    }
    await assert.rejects(guide(request, invalid, signal), InvalidAdvice)
  }
})

test('a forced answer and the three-question ceiling both reject further questions', async () => {
  const p = createProject('A shop', 'live')
  const t = buildTurn(p, ticket(p))
  const { advice } = await guide(t, fixture, signal)
  assert.equal(advice.kind, 'clarify')
  const repeat = {
    model: 'fixture',
    async generate() {
      return { advice }
    },
  }
  await assert.rejects(guide({ ...t, force: true }, repeat, signal), InvalidAdvice)
  await assert.rejects(
    guide({ ...t, questions: ['q1', 'q2', 'q3'] }, repeat, signal),
    InvalidAdvice,
  )
})

const keys = { OPENAI_API_KEY: 'openai-test', DEEPSEEK_API_KEY: 'deepseek-test' }
const deepSeek = { ...keys, GUIDE_PROVIDER: 'deepseek' }

test('provider selection defaults to the existing setup and never falls back to another key', () => {
  assert.equal(providerFor(keys)?.id, 'openai')
  assert.equal(
    providerFor({ ...keys, OPENAI_MODEL: 'custom-model' })?.provider().model,
    'custom-model',
  )
  assert.equal(
    providerFor({ ...deepSeek, DEEPSEEK_MODEL: 'deepseek-v4-pro' })?.provider().model,
    'deepseek-v4-pro',
  )
  assert.equal(providerFor({ ...deepSeek, OPENAI_API_KEY: undefined })?.id, 'deepseek')
  for (const invalid of [
    { DEEPSEEK_API_KEY: 'deepseek-test' },
    { ...deepSeek, DEEPSEEK_API_KEY: ' ' },
    { ...keys, GUIDE_PROVIDER: 'other' },
    { ...keys, GUIDE_PROVIDER: '' },
    { ...keys, OPENAI_MODEL: 'invalid model' },
    { ...deepSeek, DEEPSEEK_MODEL: 'gpt-5.4-mini' },
  ])
    assert.equal(providerFor(invalid), null)
})

function completion(text: string) {
  return Response.json({
    object: 'response',
    status: 'completed',
    usage: { input_tokens: 120, input_tokens_details: { cached_tokens: 64 }, output_tokens: 50 },
    output: [
      { type: 'reasoning', summary: [{ type: 'summary_text', text: 'excluded reasoning' }] },
      {
        type: 'message',
        role: 'assistant',
        content: [{ type: 'output_text', text }],
      },
    ],
  })
}

for (const [id, model, endpoint] of [
  ['openai', 'gpt-5.4-mini', 'https://api.openai.com/v1/responses'],
  ['deepseek', 'deepseek-flash', 'https://api.deepseek.com/responses'],
] as const) {
  test(`${id} sends a bounded structured Responses request without tools or network retries`, async () => {
    const { advice } = await guide(turn, fixture, signal)
    const env = { ...keys, GUIDE_PROVIDER: id }
    let calls = 0
    const client = providerFor(env, {
      async transport(url, config) {
        calls++
        assert.equal(String(url), endpoint)
        assert.equal(config?.method, 'POST')
        assert.equal(config?.cache, 'no-store')
        assert.equal(config?.redirect, 'error')
        const headers = new Headers(config?.headers)
        assert.equal(headers.get('authorization'), `Bearer ${id}-test`)
        const body = JSON.parse(String(config!.body))
        if (id === 'deepseek') {
          assert.deepEqual([...headers.keys()].sort(), ['accept', 'authorization', 'content-type'])
          assert.equal(body.store, undefined)
          assert.deepEqual(body.reasoning, { effort: 'none' })
        } else {
          assert.equal(body.store, false)
          assert.equal(body.reasoning, undefined)
        }
        assert.equal(body.max_output_tokens, maxOutputTokens)
        assert.equal(body.model, model)
        assert.equal(body.tools, undefined)
        assert.deepEqual(JSON.parse(body.input), JSON.parse(JSON.stringify(prepare(turn))))
        assert.ok(!body.input.includes(turn.requestId))
        const format = body.text.format
        assert.equal(format.strict, true)
        assert.equal(format.type, 'json_schema')
        assert.equal(format.schema.additionalProperties, false)
        assert.equal(format.schema.properties.advice.anyOf.length, 3)
        return completion(JSON.stringify({ advice }))
      },
    })!.provider()
    const response = await guide(turn, client, signal)
    assert.deepEqual(response.advice, advice)
    assert.equal(response.provider, id)
    assert.equal(response.model, model)
    assert.doesNotMatch(JSON.stringify(response), /excluded reasoning/)
    assert.equal(calls, 1)
    const broken = providerFor(env, {
      async transport() {
        calls++
        return Response.json({ error: { message: 'provider down' } }, { status: 500 })
      },
    })!.provider()
    await assert.rejects(guide(turn, broken, signal))
    assert.equal(calls, 2)
  })
}

test('DeepSeek repairs invalid JSON once, reports usage and preserves Serbian and provider history', async () => {
  const p = createProject(serbian, 'live')
  const key = ticket(p)
  const request = buildTurn(p, key)
  const { advice } = await guide(request, fixture, signal)
  const usage: unknown[] = []
  const instructions: string[] = []
  const client = providerFor(deepSeek, {
    onUsage: tokens => usage.push(tokens),
    async transport(_, config) {
      const data = JSON.parse(String(config?.body))
      assert.equal(JSON.parse(data.input).context.language, 'sr-Latn')
      instructions.push(data.instructions)
      return completion(instructions.length === 1 ? 'broken' : JSON.stringify({ advice }))
    },
  })!.provider()
  const response = await guide(request, client, signal)
  assert.equal(instructions.length, 2)
  assert.match(instructions[1], /Validation feedback/)
  assert.deepEqual(usage, Array(2).fill({ input: 120, cached: 64, output: 50 }))
  const saved = apply(p, key, response)
  assert.equal(importProject(JSON.stringify(saved)).decisions[0].provider, 'deepseek')
  const legacy = apply(p, key, { ...response, provider: undefined })
  assert.equal(importProject(JSON.stringify(legacy)).decisions[0].provider, undefined)
})
