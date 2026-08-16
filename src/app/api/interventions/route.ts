import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { buildInterventionWhere, fetchInterventions, serializeIntervention, validatePayload, nextReference } from '@/lib/interventions'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const search = url.searchParams.get('search') || undefined
  const operator_id = url.searchParams.get('operator_id') || undefined
  const substation_id = url.searchParams.get('substation_id') || undefined
  const equipment_id = url.searchParams.get('equipment_id') || undefined
  const type = url.searchParams.get('type') || undefined
  const priority = url.searchParams.get('priority') || undefined
  const status = url.searchParams.get('status') || undefined
  const date_from = url.searchParams.get('date_from') || undefined
  const date_to = url.searchParams.get('date_to') || undefined
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10))
  const page_size = Math.min(200, Math.max(1, parseInt(url.searchParams.get('page_size') || '100', 10)))

  const where = buildInterventionWhere({ search, operator_id, substation_id, equipment_id, type, priority, status, date_from, date_to })

  try {
  const [total, items] = await Promise.all([
    db.intervention.count({ where }),
    fetchInterventions(where, { skip: (page - 1) * page_size, take: page_size }),
  ])

  return Response.json({
    total,
    page,
    page_size,
    items: await Promise.all(items.map(serializeIntervention)),
  })
  } catch (err) {
    console.error('[interventions GET] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return Response.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const err = validatePayload(body)
  if (err) return Response.json({ detail: err }, { status: 422 })

  // Operator is ALWAYS the authenticated user — never trust client-side operator_id
  const operatorId = user.id

  try {
  // Validate references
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

  // Validate times
  if (body.end_time && body.end_time < body.start_time) {
    return Response.json({ detail: "L'heure de fin doit être postérieure à l'heure de début." }, { status: 422 })
  }

  const dateObj = new Date(body.date + 'T00:00:00.000Z')
  const year = dateObj.getUTCFullYear()
  const reference = await nextReference(year)

  const created = await db.intervention.create({
    data: {
      interventionReference: reference,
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
    action: 'CREATE',
    entityType: 'intervention',
    entityId: created.id,
    description: `Intervention ${reference} créée`,
    metadata: { reference, substation: sub.name, type: body.type },
  })

  return Response.json(await serializeIntervention(created), { status: 201 })
  } catch (err) {
    console.error('[interventions POST] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
