import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { hashPassword, verifyPassword } from '@/lib/auth'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  let body: { current_password?: string; new_password?: string; confirm_password?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const currentPassword = body.current_password || ''
  const newPassword = body.new_password || ''
  const confirmPassword = body.confirm_password || ''

  if (!currentPassword || !newPassword || !confirmPassword) {
    return Response.json({ detail: 'Tous les champs sont obligatoires.' }, { status: 422 })
  }

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return Response.json({ detail: 'Le mot de passe actuel est incorrect.' }, { status: 422 })
  }

  if (newPassword.length < 8) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins 8 caractères.' }, { status: 422 })
  }
  if (!/[A-Z]/.test(newPassword)) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins une lettre majuscule.' }, { status: 422 })
  }
  if (!/[a-z]/.test(newPassword)) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins une lettre minuscule.' }, { status: 422 })
  }
  if (!/\d/.test(newPassword)) {
    return Response.json({ detail: 'Le mot de passe doit contenir au moins un chiffre.' }, { status: 422 })
  }
  if (newPassword !== confirmPassword) {
    return Response.json({ detail: 'Les mots de passe ne correspondent pas.' }, { status: 422 })
  }
  if (newPassword === currentPassword) {
    return Response.json({ detail: 'Le nouveau mot de passe doit être différent du mot de passe actuel.' }, { status: 422 })
  }

  try {
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(newPassword) },
    })

    return Response.json({ message: 'Votre mot de passe a été modifié avec succès.' })
  } catch (err) {
    console.error('[auth/change-password] Error:', err)
    return Response.json({ detail: 'Service indisponible. Veuillez réessayer.' }, { status: 503 })
  }
}
