import { NextResponse } from 'next/server'
import { z } from 'zod'

const requestSchema = z.object({
  text: z.string().trim().min(1).max(5000),
})
const requestWindowMs = 60_000
const maxRequestsPerWindow = 8
const requestsByClient = new Map<string, { count: number; resetAt: number }>()

function isRateLimited(request: Request) {
  const client = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const now = Date.now()
  if (requestsByClient.size > 256) {
    for (const [key, value] of requestsByClient) {
      if (value.resetAt <= now) requestsByClient.delete(key)
    }
  }
  const current = requestsByClient.get(client)
  if (!current || current.resetAt <= now) {
    requestsByClient.set(client, { count: 1, resetAt: now + requestWindowMs })
    return false
  }
  if (current.count >= maxRequestsPerWindow) return true
  current.count += 1
  return false
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'AI voice is not configured.' }, { status: 503 })
  }

  let text: string
  try {
    const body: unknown = await request.json()
    const parsed = requestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Prayer text must be between 1 and 5,000 characters.' }, { status: 400 })
    }
    text = parsed.data.text
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  if (isRateLimited(request)) {
    return NextResponse.json({ error: 'Too many voice requests. Please wait a minute and try again.' }, { status: 429, headers: { 'Retry-After': '60' } })
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'canopylabs/orpheus-v1-english',
        voice: 'hannah',
        input: text,
        response_format: 'wav',
      }),
      signal: AbortSignal.timeout(60_000),
    })

    if (!response.ok) {
      return NextResponse.json({ error: 'AI voice could not be generated. Please try again.' }, { status: 502 })
    }

    return new Response(response.body, {
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'AI voice is temporarily unavailable.' }, { status: 502 })
  }
}
