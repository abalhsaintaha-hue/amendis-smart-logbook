import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  try {
  const templates = await db.interventionTemplate.findMany({
    where: {
      OR: [
        { userId: user.id },
        { isShared: true },
      ],
    },
    include: { substation: true, equipment: true },
    orderBy: { createdAt: 'desc' },
  })

  return Response.json({
    total: templates.length,
    items: templates.map((t) => ({
      id: t.id,
      name: t.name,
      user_id: t.userId,
      substation_id: t.substationId,
      substation_name: t.substation?.name || null,
      equipment_id: t.equipmentId,
      equipment_name: t.equipment?.name || null,
      priority: t.priority,
      type: t.type,
      description: t.description,
      actions_taken: t.actionsTaken,
      comments: t.comments,
      is_shared: t.isShared,
      is_owner: t.userId === user.id,
      created_at: t.createdAt.toISOString(),
      updated_at: t.updatedAt.toISOString(),
    })),
  })
  } catch (err) {
    console.error('[templates GET] Error:', err)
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

  if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
    return Response.json({ detail: 'Le nom du modèle est obligatoire.' }, { status: 422 })
  }
  if (!body.priority || !body.type || !body.description) {
    return Response.json({ detail: 'Priorité, type et description sont obligatoires.' }, { status: 422 })
  }

  try {
  const template = await db.interventionTemplate.create({
    data: {
      name: body.name.trim(),
      userId: user.id,
      substationId: body.substation_id || null,
      equipmentId: body.equipment_id || null,
      priority: body.priority,
      type: body.type,
      description: body.description,
      actionsTaken: body.actions_taken || null,
      comments: body.comments || null,
      isShared: !!body.is_shared,
    },
    include: { substation: true, equipment: true },
  })

  await logActivity({
    userId: user.id,
    action: 'CREATE',
    entityType: 'intervention',
    entityId: template.id,
    description: `Modèle d'intervention créé : ${template.name}`,
    metadata: { template_name: template.name },
  })

  return Response.json({
    id: template.id,
    name: template.name,
    user_id: template.userId,
    substation_id: template.substationId,
    substation_name: template.substation?.name || null,
    equipment_id: template.equipmentId,
    equipment_name: template.equipment?.name || null,
    priority: template.priority,
    type: template.type,
    description: template.description,
    actions_taken: template.actionsTaken,
    comments: template.comments,
    is_shared: template.isShared,
    is_owner: true,
    created_at: template.createdAt.toISOString(),
    updated_at: template.updatedAt.toISOString(),
  }, { status: 201 })
  } catch (err) {
    console.error('[templates POST] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
