import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

const VALID_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED']
const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  let body: { ids?: string[]; status?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const ids = body.ids
  const newStatus = (body.status || '').toUpperCase()

  if (!Array.isArray(ids) || ids.length === 0) {
    return Response.json({ detail: 'Aucun identifiant fourni.' }, { status: 422 })
  }
  if (ids.length > 500) {
    return Response.json({ detail: "Trop d'éléments sélectionnés (maximum 500)." }, { status: 422 })
  }
  if (!VALID_STATUSES.includes(newStatus)) {
    return Response.json({ detail: 'Statut invalide.' }, { status: 422 })
  }

  // Fetch references for activity logging before update
  try {
  const items = await db.intervention.findMany({
    where: { id: { in: ids } },
    select: { id: true, interventionReference: true, status: true },
  })

  const result = await db.intervention.updateMany({
    where: { id: { in: ids } },
    data: { status: newStatus },
  })

  await logActivity({
    userId: user.id,
    action: 'STATUS_CHANGE',
    entityType: 'intervention',
    description: `${result.count} intervention(s) passée(s) au statut "${STATUS_LABELS[newStatus] || newStatus}"`,
    metadata: { count: result.count, newStatus, references: items.map((i) => i.interventionReference) },
  })

  return Response.json({
    message: `${result.count} intervention(s) mise(s) à jour avec le statut "${STATUS_LABELS[newStatus] || newStatus}".`,
    count: result.count,
    status: newStatus,
  })
  } catch (err) {
    console.error('[interventions/bulk-status] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
