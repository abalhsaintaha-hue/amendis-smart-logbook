import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { createAccessToken, hashPassword, publicUser } from '@/lib/auth'

export const runtime = 'nodejs'

interface RegisterBody {
  first_name?: string
  last_name?: string
  password?: string
  confirm_password?: string
  role?: string
}

export async function POST(req: NextRequest) {
  let body: RegisterBody
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const firstName = (body.first_name || '').trim()
  const lastName = (body.last_name || '').trim()
  const password = body.password || ''
  const confirmPassword = body.confirm_password || ''
  const role = (body.role || '').toUpperCase()

  if (!firstName) return Response.json({ detail: 'Le prénom est obligatoire.' }, { status: 422 })
  if (!lastName) return Response.json({ detail: 'Le nom est obligatoire.' }, { status: 422 })
  if (!role || !['CHEF', 'OPERATOR'].includes(role)) {
    return Response.json({ detail: 'Veuillez sélectionner un rôle.' }, { status: 422 })
  }
  if (password.length < 8) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins 8 caractères.' }, { status: 422 })
  }
  if (!/[A-Z]/.test(password)) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins une lettre majuscule.' }, { status: 422 })
  }
  if (!/[a-z]/.test(password)) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins une lettre minuscule.' }, { status: 422 })
  }
  if (!/\d/.test(password)) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins un chiffre.' }, { status: 422 })
  }
  if (password !== confirmPassword) {
    return Response.json({ detail: 'Les mots de passe ne correspondent pas.' }, { status: 422 })
  }

  const loginId = `${lastName} ${firstName}`.replace(/\s+/g, ' ').trim()

  try {
    // Check duplicates
    const duplicate = await db.user.findFirst({
      where: { OR: [{ loginId }, { username: loginId }] },
    })
    if (duplicate) {
      return Response.json({ detail: 'Un compte existe déjà avec ce nom et prénom.' }, { status: 409 })
    }

    const user = await db.user.create({
      data: {
        firstName,
        lastName,
        fullName: loginId,
        loginId,
        username: loginId,
        passwordHash: hashPassword(password),
        role: role as 'CHEF' | 'OPERATOR',
        isActive: true,
      },
    })

    const token = createAccessToken(user.loginId || user.username)
    return Response.json({
      message: 'Votre compte a été créé avec succès.',
      login_id: loginId,
      access_token: token,
      user: publicUser(user),
    }, { status: 201 })
  } catch (err) {
    console.error('[auth/register] Error:', err)
    return Response.json({ detail: 'Service indisponible. Veuillez réessayer.' }, { status: 503 })
  }
}
