import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { createAccessToken, hashPassword, publicUser, verifyPassword } from '@/lib/auth'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  let body: { username?: string; password?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }
  const username = (body.username || '').trim()
  const password = body.password || ''
  if (!username || !password) {
    return Response.json({ detail: 'Identifiant ou mot de passe incorrect.' }, { status: 401 })
  }

  try {
    const user = await db.user.findFirst({
      where: {
        OR: [{ username }, { loginId: username }],
        isActive: true,
      },
    })

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return Response.json({ detail: 'Identifiant ou mot de passe incorrect.' }, { status: 401 })
    }

    await logActivity({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'auth',
      entityId: user.id,
      description: `Connexion de ${user.fullName}`,
    })

    const token = createAccessToken(user.loginId || user.username)
    return Response.json({ access_token: token, token_type: 'bearer', user: publicUser(user) })
  } catch (err) {
    console.error('[auth/login] Error:', err)
    return Response.json({ detail: 'Service indisponible. Veuillez réessayer.' }, { status: 503 })
  }
}
