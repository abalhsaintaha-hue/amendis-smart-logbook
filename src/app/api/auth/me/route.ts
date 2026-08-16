import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/api-auth'
import { publicUser } from '@/lib/auth'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
  return Response.json(publicUser(user))
}
