import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { createProject, ticket } from '../lib/guide/project'
import { buildTurn } from '../lib/guide/turn'
import { handlePost, serviceFor, type Service } from '../lib/guide/server/http'
import { localQuota, sharedQuota } from '../lib/guide/server/quota'
import { fixture, freight } from './fixtures'

const p = createProject(freight, 'live')
const body = buildTurn(p, ticket(p))
const origin = 'https://www.tisacode.com'

function post(content: unknown = body, headers: Record<string, string> = {}, signal?: AbortSignal) {
  return new Request(origin + '/api/guide', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-guide-provider': 'openai',
      origin,
      ...headers,
    },
    body: typeof content === 'string' ? content : JSON.stringify(content),
    signal,
  })
}
const service = (): Service => ({
  origin,
  id: 'openai',
  quota: localQuota(),
  provider: () => fixture,
})

test('live advice stays off by default even with keys, quota and a matching origin', async () => {
  const configured = {
    NODE_ENV: 'production',
    DEEPSEEK_API_KEY: 'fake',
    OPENAI_API_KEY: 'fake',
    UPSTASH_REDIS_REST_URL: 'https://cache.invalid',
    UPSTASH_REDIS_REST_TOKEN: 'test',
    GUIDE_ORIGIN: origin,
    GUIDE_DAILY_TURNS: '20',
  }
  for (const provider of ['openai', 'deepseek']) {
    const env = { ...configured, GUIDE_PROVIDER: provider }
    const request = post(body, { 'x-guide-provider': provider })
    for (const flag of [undefined, '', 'false', '1', 'TRUE']) {
      const service = serviceFor(request, { ...env, GUIDE_LIVE_ENABLED: flag })
      assert.equal(service, null)
      assert.equal((await handlePost(request, service)).status, 503)
      assert.equal(request.bodyUsed, false)
    }
    assert.equal(serviceFor(request, { ...env, GUIDE_LIVE_ENABLED: 'true' })?.id, provider)
  }
  const localhost = new Request('http://127.0.0.1:3000/api/guide')
  assert.equal(serviceFor(localhost, { ...configured, NODE_ENV: 'development' }), null)
})

test('billable access requires a configured origin, explicit budget and shared store in production', async () => {
  const production = { NODE_ENV: 'production', OPENAI_API_KEY: 'fake', GUIDE_LIVE_ENABLED: 'true' }
  const localhost = new Request('http://127.0.0.1:3000/api/guide')
  assert.equal(serviceFor(localhost, production), null)
  assert.equal(serviceFor(post(), { ...production, NODE_ENV: 'development' }), null)
  assert.ok(serviceFor(localhost, { ...production, NODE_ENV: 'development' }))
  const limits = {
    ...production,
    UPSTASH_REDIS_REST_URL: 'https://cache.invalid',
    UPSTASH_REDIS_REST_TOKEN: 'test',
    GUIDE_ORIGIN: origin,
  }
  assert.equal(serviceFor(post(), limits), null)
  assert.ok(serviceFor(post(), { ...limits, GUIDE_DAILY_TURNS: '20' }))
  const deepSeek = { ...limits, GUIDE_PROVIDER: 'deepseek', DEEPSEEK_API_KEY: 'fake' }
  assert.equal(serviceFor(post(), deepSeek), null)
  assert.equal(serviceFor(post(), { ...deepSeek, GUIDE_DAILY_TURNS: '20' })?.id, 'deepseek')
  assert.equal((await handlePost(post(), null)).status, 503)
})

test('the disclosed provider is required before reading input, using quota or generating', async () => {
  let charges = 0
  const s: Service = {
    origin,
    id: 'deepseek',
    quota: async () => {
      charges++
      return 'allowed'
    },
    provider: () => ({ ...fixture, id: 'deepseek' }),
  }
  const missing = post()
  missing.headers.delete('x-guide-provider')
  for (const request of [missing, post(), post('broken', { 'x-guide-provider': 'unknown' })]) {
    const response = await handlePost(request, s)
    assert.equal(response.status, 412)
    assert.deepEqual(await response.json(), { error: 'provider_changed', provider: 'deepseek' })
    assert.equal(request.bodyUsed, false)
    assert.equal(charges, 0)
  }
  const accepted = await handlePost(post(body, { 'x-guide-provider': 'deepseek' }), s)
  assert.equal(accepted.status, 200)
  assert.equal((await accepted.json()).provider, 'deepseek')
  assert.equal(charges, 1)
})

test('invalid origins, oversized bodies, malformed requests and foreign fields never call the provider', async () => {
  let calls = 0
  const s = {
    ...service(),
    provider: () => {
      calls++
      return fixture
    },
  }
  for (const [request, status] of [
    [post(body, { origin: 'https://x.invalid' }), 403],
    [post(body, { origin: '' }), 403],
    [post(body, { 'sec-fetch-site': 'cross-site' }), 403],
    [post(body, { 'content-length': '9999999' }), 413],
    [post(body, { 'content-type': 'text/plain' }), 415],
    [post('😀'.repeat(18000)), 413],
    [post('broken'), 400],
    [post({ ...body, evidence: [] }), 400],
    [post({ ...body, visitorName: 'no' }), 400],
    [post({ ...body, requestId: 'bad ID' }), 400],
  ] as const) {
    const response = await handlePost(request, s)
    assert.equal(response.status, status)
    assert.match(response.headers.get('cache-control')!, /no-store/)
  }
  assert.equal(calls, 0)
})

test('rate and duplicate limits apply before generation, unavailable quota fails closed', async () => {
  let now = 0
  const s = { ...service(), quota: localQuota(() => now) }
  const response = await handlePost(post(), s)
  assert.equal(response.status, 200)
  assert.equal((await response.json()).requestId, body.requestId)
  assert.equal((await handlePost(post(), s)).status, 409)
  const fresh = () => post({ ...body, requestId: crypto.randomUUID() })
  for (let i = 0; i < 5; i++) assert.equal((await handlePost(fresh(), s)).status, 200)
  assert.equal((await handlePost(fresh(), s)).status, 429)
  now = 60001
  assert.equal((await handlePost(fresh(), s)).status, 200)
  let run = false
  const offline = await handlePost(post(), {
    ...s,
    quota: async () => {
      throw new Error('quota down')
    },
    provider: () => {
      run = true
      return fixture
    },
  })
  assert.equal(offline.status, 503)
  assert.equal(run, false)
})

test('shared quota uses one atomic REST call with keyed digests and no project content', async () => {
  const seen: string[] = []
  const signal = new AbortController().signal
  for (const [code, result] of [
    [1, 'allowed'],
    [2, 'duplicate'],
    [0, 'limited'],
  ] as const) {
    const reserve = sharedQuota(
      'https://redis.invalid',
      'secret',
      '192.0.2.1',
      30,
      async (_, options) => {
        const text = String(options?.body)
        assert.doesNotMatch(text, /192\.0\.2|secret|dispatcher/)
        assert.ok(!text.includes(body.requestId))
        const cmd = JSON.parse(text)
        assert.equal(cmd[0], 'EVAL')
        assert.equal(cmd.at(-1), '30')
        seen.push(cmd[3])
        return Response.json({ result: code })
      },
    )
    assert.equal(await reserve(body.requestId, signal), result)
  }
  assert.equal(new Set(seen).size, 1)
  const fail = sharedQuota('https://cache.invalid', 'token', 'client', 100, async () =>
    Response.json({ error: 'NOAUTH' }),
  )
  await assert.rejects(fail('test', signal))
})

test('provider failures do not echo data, timeout and cancellation abort work', async () => {
  const failed = await handlePost(post(), {
    ...service(),
    provider: () => ({
      model: 'x',
      async generate() {
        throw new Error(freight)
      },
    }),
  })
  assert.equal(failed.status, 503)
  assert.doesNotMatch(await failed.text(), /dispatcher/)
  const invalid = await handlePost(post(), {
    ...service(),
    provider: () => ({
      model: 'x',
      async generate() {
        return {}
      },
    }),
  })
  assert.equal(invalid.status, 502)
  const slow = {
    ...service(),
    provider: () => ({
      model: 'x',
      async generate(_: unknown, signal: AbortSignal) {
        return delay(5000, {}, { signal })
      },
    }),
  }
  assert.equal((await handlePost(post(), slow, 10)).status, 504)
  const controller = new AbortController()
  const running = handlePost(post(body, {}, controller.signal), { ...slow, quota: localQuota() })
  controller.abort()
  assert.equal((await running).status, 504)
})
