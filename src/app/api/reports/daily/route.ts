import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { buildInterventionWhere, fetchInterventions } from '@/lib/interventions'
import { STATUS_LABELS } from '@/lib/reference-data'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const dayParam = url.searchParams.get('day') || new Date().toISOString().slice(0, 10)
  const dayStart = new Date(dayParam + 'T00:00:00.000Z')
  const dayEnd = new Date(dayParam + 'T23:59:59.999Z')

  try {
  const items = await db.intervention.findMany({
    where: { date: { gte: dayStart, lte: dayEnd } },
    include: { operator: true, substation: true, equipment: true },
    orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
  })

  return Response.json(items.map((item) => ({
    id: item.id,
    reference: item.interventionReference,
    date: item.date.toISOString().slice(0, 10),
    operator: item.operator.fullName,
    substation: item.substation.name,
    equipment: item.customEquipment || item.equipment.name,
    type: item.customInterventionType || item.type,
    travaux: item.actionsTaken || item.description,
    status: STATUS_LABELS[item.status] || item.status,
    duration: item.endTime ? `${item.startTime} - ${item.endTime}` : 'En cours',
  })))
  } catch (err) {
    console.error('[reports/daily] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
