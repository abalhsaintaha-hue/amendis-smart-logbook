import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  let body: { ids?: string[]; operator_id?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const ids = body.ids
  const operatorId = body.operator_id

  if (!Array.isArray(ids) || ids.length === 0) {
    return Response.json({ detail: 'Aucun identifiant fourni.' }, { status: 422 })
  }
  if (ids.length > 500) {
    return Response.json({ detail: "Trop d'éléments sélectionnés (maximum 500)." }, { status: 422 })
  }
  if (!operatorId) {
    return Response.json({ detail: 'Opérateur invalide.' }, { status: 422 })
  }

  // Validate operator exists
  try {
  const operator = await db.user.findUnique({ where: { id: operatorId } })
  if (!operator || !operator.isActive) {
    return Response.json({ detail: 'Opérateur invalide.' }, { status: 422 })
  }

  // Fetch references for activity logging
  const items = await db.intervention.findMany({
    where: { id: { in: ids } },
    select: { id: true, interventionReference: true },
  })

  const result = await db.intervention.updateMany({
    where: { id: { in: ids } },
    data: { operatorId },
  })

  await logActivity({
    userId: user.id,
    action: 'UPDATE',
    entityType: 'intervention',
    description: `${result.count} intervention(s) réassignée(s) à ${operator.fullName}`,
    metadata: { count: result.count, operator: operator.fullName, references: items.map((i) => i.interventionReference) },
  })

  return Response.json({
    message: `${result.count} intervention(s) réassignée(s) à ${operator.fullName}.`,
    count: result.count,
    operator: operator.fullName,
  })
  } catch (err) {
    console.error('[interventions/bulk-assign] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
