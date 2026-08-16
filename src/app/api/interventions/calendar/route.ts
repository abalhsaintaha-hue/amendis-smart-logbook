import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const year = parseInt(url.searchParams.get('year') || String(new Date().getFullYear()), 10)
  const month = parseInt(url.searchParams.get('month') || String(new Date().getMonth() + 1), 10)

  // Build date range for the month
  const startDate = new Date(Date.UTC(year, month - 1, 1))
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))

  try {
  const items = await db.intervention.findMany({
    where: {
      date: { gte: startDate, lte: endDate },
    },
    include: { operator: true, substation: true, equipment: true },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  })

  // Group by day
  const byDay: Record<string, any[]> = {}
  for (const item of items) {
    const dayKey = item.date.toISOString().slice(0, 10)
    if (!byDay[dayKey]) byDay[dayKey] = []
    byDay[dayKey].push({
      id: item.id,
      reference: item.interventionReference,
      date: dayKey,
      start_time: item.startTime,
      end_time: item.endTime,
      operator: item.operator.fullName,
      substation: item.substation.name,
      equipment: item.customEquipment || item.equipment.name,
      type: item.customInterventionType || item.type,
      priority: item.priority,
      status: item.status,
    })
  }

  return Response.json({
    year,
    month,
    total: items.length,
    by_day: byDay,
  })
  } catch (err) {
    console.error('[interventions/calendar] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
