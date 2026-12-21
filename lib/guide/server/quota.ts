import 'server-only'
import { createHmac } from 'node:crypto'

export type Quota = (
  requestId: string,
  signal: AbortSignal,
) => Promise<'allowed' | 'limited' | 'duplicate'>
const perMinute = 6

// One atomic reservation across instances. The daily ceiling counts turns,
// each of which buys at most two capped generations (initial + schema repair).
export const reserveScript = `
if redis.call("EXISTS", KEYS[1]) == 1 then return 2 end
if tonumber(redis.call("GET", KEYS[2]) or "0") >= tonumber(ARGV[1]) or
   tonumber(redis.call("GET", KEYS[3]) or "0") >= tonumber(ARGV[2]) then return 0 end
redis.call("SET", KEYS[1], "1", "EX", 600)
if redis.call("INCR", KEYS[2]) == 1 then redis.call("EXPIRE", KEYS[2], 60) end
if redis.call("INCR", KEYS[3]) == 1 then redis.call("EXPIRE", KEYS[3], 86400) end
return 1`

export function sharedQuota(
  url: string,
  token: string,
  client: string,
  limit: number,
  send = fetch,
): Quota {
  const key = (value: string) => createHmac('sha256', token).update(value).digest('hex')
  return async (requestId, signal) => {
    const response = await send(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify([
        'EVAL',
        reserveScript,
        '3',
        'guide:seen:' + key(requestId),
        'guide:minute:' + key(client),
        'guide:daily',
        String(perMinute),
        String(limit),
      ]),
      signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
      cache: 'no-store',
      redirect: 'error',
    })
    if (!response.ok) throw new Error('Quota unavailable')
    const { result } = await response.json()
    if (result === 2) return 'duplicate'
    if (result === 0) return 'limited'
    if (result !== 1) throw new Error('Quota unavailable')
    return 'allowed'
  }
}

export function localQuota(now = Date.now): Quota {
  const seen = new Map<string, number>()
  return async requestId => {
    const time = now()
    for (const [id, at] of seen) if (at <= time - 600000) seen.delete(id)
    if (seen.has(requestId)) return 'duplicate'
    if ([...seen.values()].filter(at => at > time - 60000).length >= perMinute) return 'limited'
    seen.set(requestId, time)
    return 'allowed'
  }
}
