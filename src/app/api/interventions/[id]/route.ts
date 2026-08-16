import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { fetchIntervention, serializeIntervention, validatePayload } from '@/lib/interventions'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
  const { id } = await params
  try {
  const item = await fetchIntervention(id)
  if (!item) return Response.json({ detail: 'Intervention introuvable.' }, { status: 404 })
  return Response.json(await serializeIntervention(item))
  } catch (err) {
    console.error('[interventions/[id] GET] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
  const { id } = await params

  let body: any
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const err = validatePayload(body)
  if (err) return Response.json({ detail: err }, { status: 422 })

  try {
  const existing = await db.intervention.findUnique({ where: { id } })
  if (!existing) return Response.json({ detail: 'Intervention introuvable.' }, { status: 404 })

  // Operator is NEVER changed on update — always preserve the original creator
  const operatorId = existing.operatorId

  const [sub, eq] = await Promise.all([
    db.substation.findUnique({ where: { id: body.substation_id } }),
    db.equipment.findUnique({ where: { id: body.equipment_id } }),
  ])
  if (!sub) return Response.json({ detail: 'Poste invalide.' }, { status: 422 })
  if (!eq) return Response.json({ detail: 'Équipement invalide.' }, { status: 422 })
  if (eq.name === 'Autre' && !body.custom_equipment) {
    return Response.json({ detail: "Préciser l'équipement est obligatoire." }, { status: 422 })
  }
  if (body.type === 'Autre' && !body.custom_intervention_type) {
    return Response.json({ detail: "Préciser le type d'intervention est obligatoire." }, { status: 422 })
  }
  if (body.end_time && body.end_time < body.start_time) {
    return Response.json({ detail: "L'heure de fin doit être postérieure à l'heure de début." }, { status: 422 })
  }

  const dateObj = new Date(body.date + 'T00:00:00.000Z')
  const updated = await db.intervention.update({
    where: { id },
    data: {
      date: dateObj,
      startTime: body.start_time,
      endTime: body.end_time || null,
      operatorId,
      substationId: body.substation_id,
      equipmentId: body.equipment_id,
      priority: body.priority,
      type: body.type,
      customEquipment: body.custom_equipment || null,
      customInterventionType: body.custom_intervention_type || null,
      description: body.description,
      actionsTaken: body.actions_taken || null,
      status: body.status,
      comments: body.comments || null,
    },
    include: { operator: true, substation: true, equipment: true },
  })

  await logActivity({
    userId: user.id,
    action: 'UPDATE',
    entityType: 'intervention',
    entityId: id,
    description: `Intervention ${existing.interventionReference} modifiée`,
    metadata: { reference: existing.interventionReference },
  })

  return Response.json(await serializeIntervention(updated))
  } catch (err) {
    console.error('[interventions/[id] PUT] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
  const { id } = await params
  try {
  const existing = await db.intervention.findUnique({ where: { id } })
  if (!existing) return Response.json({ detail: 'Intervention introuvable.' }, { status: 404 })
  await db.intervention.delete({ where: { id } })

  await logActivity({
    userId: user.id,
    action: 'DELETE',
    entityType: 'intervention',
    entityId: id,
    description: `Intervention ${existing.interventionReference} supprimée`,
    metadata: { reference: existing.interventionReference },
  })

  return Response.json({ message: 'Intervention supprimée.' })
  } catch (err) {
    console.error('[interventions/[id] DELETE] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
