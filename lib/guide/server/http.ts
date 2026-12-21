import 'server-only'
import type { ProviderId } from '../contracts'
import { guide, InvalidAdvice, InvalidTurn, validateTurn, type Provider } from '../guidance'
import { localQuota, sharedQuota, type Quota } from './quota'
import { providerFor } from './providers'

export type Service = { origin: string; quota: Quota; id: ProviderId; provider: () => Provider }
const developmentQuota = localQuota()
const maxBytes = 64 * 1024

export function serviceFor(
  request: Request,
  env: Record<string, string | undefined> = process.env,
): Service | null {
  // Credentials can already exist for other features. Live advice is opt-in.
  if (env.GUIDE_LIVE_ENABLED !== 'true') return null
  const selected = providerFor(env)
  if (!selected) return null
  const url = new URL(request.url)
  if (
    env.NODE_ENV === 'development' &&
    !env.VERCEL &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  ) {
    return { origin: url.origin, quota: developmentQuota, ...selected }
  }
  const origin = env.GUIDE_ORIGIN
  const redis = env.UPSTASH_REDIS_REST_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN
  const daily = Number(env.GUIDE_DAILY_TURNS)
  if (
    !origin ||
    !redis ||
    !token ||
    !Number.isSafeInteger(daily) ||
    daily < 1 ||
    !/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(origin) ||
    !/^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/.test(redis)
  )
    return null
  // On other hosts share one conservative bucket. Never trust arbitrary X-Forwarded-For.
  const ip = env.VERCEL === '1' && request.headers.get('x-vercel-forwarded-for')
  return { origin, ...selected, quota: sharedQuota(redis, token, ip || 'shared', daily) }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      ...(status === 429 && { 'Retry-After': '60' }),
    },
  })
}

class TooLarge extends Error {}
async function readBody(request: Request, signal: AbortSignal) {
  const reader = request.body?.getReader()
  if (!reader) throw new InvalidTurn()
  const stop = () => void reader.cancel().catch(() => {})
  signal.addEventListener('abort', stop, { once: true })
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true })
    let size = 0
    let raw = ''
    while (true) {
      const { done, value } = await reader.read()
      signal.throwIfAborted()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) {
        stop()
        throw new TooLarge()
      }
      raw += decoder.decode(value, { stream: true })
    }
    return validateTurn(JSON.parse(raw + decoder.decode()))
  } catch (error) {
    if (error instanceof TooLarge) throw error
    throw new InvalidTurn()
  } finally {
    signal.removeEventListener('abort', stop)
  }
}

export async function handlePost(request: Request, service: Service | null, timeout = 28_000) {
  if (!service) return json({ error: 'unavailable' }, 503)
  if (
    request.headers.get('origin') !== service.origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return json({ error: 'origin' }, 403)
  // A tab can outlive a deployment. Require the provider named in its notice
  // before reading the turn, reserving quota or sending any project content.
  if (request.headers.get('x-guide-provider') !== service.id)
    return json({ error: 'provider_changed', provider: service.id }, 412)
  if (
    request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' ||
    request.headers.has('content-encoding')
  )
    return json({ error: 'media' }, 415)
  if (Number(request.headers.get('content-length')) > maxBytes) return json({ error: 'size' }, 413)
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(timeout)])
  try {
    const turn = await readBody(request, signal)
    signal.throwIfAborted()
    const allowed = await service.quota(turn.requestId, signal)
    if (allowed !== 'allowed') return json({ error: allowed }, allowed === 'duplicate' ? 409 : 429)
    return json(await guide(turn, service.provider(), signal))
  } catch (error) {
    // No raw provider messages, prompts, project IDs or request bodies in logs or errors.
    if (signal.aborted) return json({ error: 'timeout' }, 504)
    if (error instanceof TooLarge) return json({ error: 'size' }, 413)
    if (error instanceof InvalidTurn) return json({ error: 'input' }, 400)
    if (error instanceof InvalidAdvice) return json({ error: 'invalid' }, 502)
    if (error && typeof error === 'object' && 'status' in error && error.status === 429) {
      return json({ error: 'limited' }, 429)
    }
    return json({ error: 'unavailable' }, 503)
  }
}
