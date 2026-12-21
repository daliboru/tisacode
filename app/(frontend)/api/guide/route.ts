import { handlePost, json, serviceFor } from '@/lib/guide/server/http'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

export function GET(request: Request) {
  const service = serviceFor(request)
  return json(service ? { available: true, provider: service.id } : { available: false })
}

export function POST(request: Request) {
  return handlePost(request, serviceFor(request))
}
