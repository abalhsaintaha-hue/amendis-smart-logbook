import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { serializeIntervention } from '@/lib/interventions'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

const VALID_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED']
const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const { id } = await params

  let body: { status?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const newStatus = (body.status || '').toUpperCase()
  if (!VALID_STATUSES.includes(newStatus)) {
    return Response.json({ detail: 'Statut invalide.' }, { status: 422 })
  }

  try {
  const existing = await db.intervention.findUnique({ where: { id } })
  if (!existing) return Response.json({ detail: 'Intervention introuvable.' }, { status: 404 })

  const oldStatus = existing.status

  const updated = await db.intervention.update({
    where: { id },
    data: { status: newStatus },
    include: { operator: true, substation: true, equipment: true },
  })

  await logActivity({
    userId: user.id,
    action: 'STATUS_CHANGE',
    entityType: 'intervention',
    entityId: id,
    description: `Statut de ${existing.interventionReference} : ${STATUS_LABELS[oldStatus] || oldStatus} → ${STATUS_LABELS[newStatus] || newStatus}`,
    metadata: { reference: existing.interventionReference, oldStatus, newStatus },
  })

  return Response.json(await serializeIntervention(updated))
  } catch (err) {
    console.error('[interventions/[id]/status] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
