import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { verifyAccessToken } from '@/lib/auth'

export async function getCurrentUser(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth || !auth.startsWith('Bearer ')) return null
  const token = auth.slice(7)
  const payload = verifyAccessToken(token)
  if (!payload || !payload.sub) return null
  try {
    const user = await db.user.findFirst({
      where: { OR: [{ loginId: payload.sub }, { username: payload.sub }], isActive: true },
    })
    return user
  } catch (err) {
    console.error('[api-auth] DB error in getCurrentUser:', err)
    return null
  }
}

export function unauthorized() {
  return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
}

export function errorResponse(detail: string, status = 400) {
  return Response.json({ detail }, { status })
}
