import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  let body: { ids?: string[] }
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const ids = body.ids
  if (!Array.isArray(ids) || ids.length === 0) {
    return Response.json({ detail: 'Aucun identifiant fourni.' }, { status: 422 })
  }

  if (ids.length > 500) {
    return Response.json({ detail: "Trop d'éléments sélectionnés (maximum 500)." }, { status: 422 })
  }

  // Fetch references for activity logging before deletion
  try {
  const items = await db.intervention.findMany({
    where: { id: { in: ids } },
    select: { id: true, interventionReference: true },
  })

  const result = await db.intervention.deleteMany({
    where: { id: { in: ids } },
  })

  await logActivity({
    userId: user.id,
    action: 'DELETE',
    entityType: 'intervention',
    description: `${result.count} intervention(s) supprimée(s) en lot`,
    metadata: { count: result.count, references: items.map((i) => i.interventionReference) },
  })

  return Response.json({
    message: `${result.count} intervention(s) supprimée(s) avec succès.`,
    count: result.count,
  })
  } catch (err) {
    console.error('[interventions/bulk-delete] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
