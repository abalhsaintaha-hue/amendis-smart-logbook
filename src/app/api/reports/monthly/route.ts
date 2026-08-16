import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { durationMinutes, frenchSort } from '@/lib/interventions'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const now = new Date()
  const year = parseInt(url.searchParams.get('year') || String(now.getUTCFullYear()), 10)
  const month = parseInt(url.searchParams.get('month') || String(now.getUTCMonth() + 1), 10)

  const start = new Date(Date.UTC(year, month - 1, 1))
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))

  try {
  const items = await db.intervention.findMany({
    where: { date: { gte: start, lte: end } },
    include: { operator: true, substation: true, equipment: true },
    orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
  })

  const durations = items
    .map((i) => durationMinutes(i.date, i.startTime, i.endTime))
    .filter((d): d is number => d !== null)

  const operators: Record<string, number> = {}
  const substations: Record<string, number> = {}
  for (const item of items) {
    operators[item.operator.fullName] = (operators[item.operator.fullName] || 0) + 1
    substations[item.substation.name] = (substations[item.substation.name] || 0) + 1
  }

  return Response.json({
    month: `${year}-${String(month).padStart(2, '0')}`,
    interventions: items.length,
    incidents: items.filter((i) => i.type === 'Incident').length,
    average_duration: durations.length ? `${Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)} min` : 'Donnée non disponible',
    operators: Object.entries(operators)
      .sort((a, b) => b[1] - a[1] || frenchSort(a[0]).localeCompare(frenchSort(b[0])))
      .map(([name, count]) => ({ name, count })),
    substations: Object.entries(substations)
      .sort((a, b) => b[1] - a[1] || frenchSort(a[0]).localeCompare(frenchSort(b[0])))
      .map(([name, count]) => ({ name, count })),
    observations: 'Données calculées à partir des interventions enregistrées.',
  })
  } catch (err) {
    console.error('[reports/monthly] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
