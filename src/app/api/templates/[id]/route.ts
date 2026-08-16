import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const { id } = await params
  try {
  const template = await db.interventionTemplate.findUnique({
    where: { id },
    include: { substation: true, equipment: true },
  })
  if (!template) return Response.json({ detail: 'Modèle introuvable.' }, { status: 404 })

  // Only owner or shared templates are accessible
  if (template.userId !== user.id && !template.isShared) {
    return Response.json({ detail: 'Accès non autorisé.' }, { status: 403 })
  }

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
    is_owner: template.userId === user.id,
    created_at: template.createdAt.toISOString(),
    updated_at: template.updatedAt.toISOString(),
  })
  } catch (err) {
    console.error('[templates/[id] GET] Error:', err)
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

  if (!body.name || typeof body.name !== 'string' || body.name.trim().length === 0) {
    return Response.json({ detail: 'Le nom du modèle est obligatoire.' }, { status: 422 })
  }
  if (!body.priority || !body.type || !body.description) {
    return Response.json({ detail: 'Priorité, type et description sont obligatoires.' }, { status: 422 })
  }

  try {
  const existing = await db.interventionTemplate.findUnique({ where: { id } })
  if (!existing) return Response.json({ detail: 'Modèle introuvable.' }, { status: 404 })
  if (existing.userId !== user.id) {
    return Response.json({ detail: 'Vous ne pouvez modifier que vos propres modèles.' }, { status: 403 })
  }

  const updated = await db.interventionTemplate.update({
    where: { id },
    data: {
      name: body.name.trim(),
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
    action: 'UPDATE',
    entityType: 'intervention',
    entityId: id,
    description: `Modèle d'intervention modifié : ${updated.name}`,
    metadata: { template_name: updated.name },
  })

  return Response.json({
    id: updated.id,
    name: updated.name,
    user_id: updated.userId,
    substation_id: updated.substationId,
    substation_name: updated.substation?.name || null,
    equipment_id: updated.equipmentId,
    equipment_name: updated.equipment?.name || null,
    priority: updated.priority,
    type: updated.type,
    description: updated.description,
    actions_taken: updated.actionsTaken,
    comments: updated.comments,
    is_shared: updated.isShared,
    is_owner: true,
    created_at: updated.createdAt.toISOString(),
    updated_at: updated.updatedAt.toISOString(),
  })
  } catch (err) {
    console.error('[templates/[id] PUT] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const { id } = await params
  try {
  const template = await db.interventionTemplate.findUnique({ where: { id } })
  if (!template) return Response.json({ detail: 'Modèle introuvable.' }, { status: 404 })
  if (template.userId !== user.id) {
    return Response.json({ detail: 'Vous ne pouvez supprimer que vos propres modèles.' }, { status: 403 })
  }

  await db.interventionTemplate.delete({ where: { id } })

  await logActivity({
    userId: user.id,
    action: 'DELETE',
    entityType: 'intervention',
    entityId: id,
    description: `Modèle d'intervention supprimé : ${template.name}`,
  })

  return Response.json({ message: 'Modèle supprimé.' })
  } catch (err) {
    console.error('[templates/[id] DELETE] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
