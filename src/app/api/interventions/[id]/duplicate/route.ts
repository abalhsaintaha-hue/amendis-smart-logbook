import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { nextReference, serializeIntervention } from '@/lib/interventions'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const { id } = await params
  try {
  const original = await db.intervention.findUnique({
    where: { id },
    include: { operator: true, substation: true, equipment: true },
  })
  if (!original) return Response.json({ detail: 'Intervention introuvable.' }, { status: 404 })

  // Generate new reference for today's date
  const today = new Date()
  const reference = await nextReference(today.getUTCFullYear())

  const duplicated = await db.intervention.create({
    data: {
      interventionReference: reference,
      date: today,
      startTime: original.startTime,
      endTime: null, // Reset end time for new intervention
      operatorId: user.id, // Assign to current user
      substationId: original.substationId,
      equipmentId: original.equipmentId,
      priority: original.priority,
      type: original.type,
      customEquipment: original.customEquipment,
      customInterventionType: original.customInterventionType,
      description: original.description,
      actionsTaken: original.actionsTaken,
      status: 'OPEN', // Reset status to OPEN
      comments: original.comments,
    },
    include: { operator: true, substation: true, equipment: true },
  })

  await logActivity({
    userId: user.id,
    action: 'CREATE',
    entityType: 'intervention',
    entityId: duplicated.id,
    description: `Intervention ${reference} créée par duplication de ${original.interventionReference}`,
    metadata: { reference, duplicatedFrom: original.interventionReference },
  })

  return Response.json(await serializeIntervention(duplicated), { status: 201 })
  } catch (err) {
    console.error('[interventions/[id]/duplicate] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
