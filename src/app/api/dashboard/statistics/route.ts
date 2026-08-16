import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { buildInterventionWhere, durationMinutes, fetchInterventions, frenchSort } from '@/lib/interventions'
import { STATUS_LABELS } from '@/lib/reference-data'

export const runtime = 'nodejs'

function getPeriodRange(period: string): { date_from?: string; date_to?: string } {
  const now = new Date()
  const todayStr = now.toISOString().slice(0, 10)
  if (period === 'today') {
    return { date_from: todayStr, date_to: todayStr }
  }
  if (period === 'week') {
    // Start of current week (Monday)
    const day = now.getDay() // 0=Sun, 1=Mon...
    const diff = day === 0 ? 6 : day - 1
    const monday = new Date(now)
    monday.setDate(now.getDate() - diff)
    monday.setHours(0, 0, 0, 0)
    return { date_from: monday.toISOString().slice(0, 10), date_to: todayStr }
  }
  if (period === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
    return { date_from: first.toISOString().slice(0, 10), date_to: todayStr }
  }
  if (period === 'year') {
    const first = new Date(now.getFullYear(), 0, 1)
    return { date_from: first.toISOString().slice(0, 10), date_to: todayStr }
  }
  return {}
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const period = url.searchParams.get('period') || 'all'
  const search = url.searchParams.get('search') || undefined
  const operator_id = url.searchParams.get('operator_id') || undefined
  const substation_id = url.searchParams.get('substation_id') || undefined
  const equipment_id = url.searchParams.get('equipment_id') || undefined
  const type = url.searchParams.get('type') || undefined
  const priority = url.searchParams.get('priority') || undefined
  const status = url.searchParams.get('status') || undefined
  const explicitFrom = url.searchParams.get('date_from') || undefined
  const explicitTo = url.searchParams.get('date_to') || undefined

  const periodRange = getPeriodRange(period)
  const date_from = explicitFrom || periodRange.date_from
  const date_to = explicitTo || periodRange.date_to

  const where = buildInterventionWhere({ search, operator_id, substation_id, equipment_id, type, priority, status, date_from, date_to })

  try {
  const items = await fetchInterventions(where)

  // Compute previous period for trend comparison
  let previousCount: number | null = null
  let previousIncidents: number | null = null
  let previousPredictive: number | null = null
  let previousCorrective: number | null = null
  if (period !== 'all' && date_from && date_to) {
    const currentStart = new Date(date_from + 'T00:00:00.000Z')
    const currentEnd = new Date(date_to + 'T23:59:59.999Z')
    const durationMs = currentEnd.getTime() - currentStart.getTime()
    const prevEnd = new Date(currentStart.getTime() - 1)
    const prevStart = new Date(prevEnd.getTime() - durationMs)
    const prevWhere = buildInterventionWhere({
      date_from: prevStart.toISOString().slice(0, 10),
      date_to: prevEnd.toISOString().slice(0, 10),
    })
    const prevItems = await fetchInterventions(prevWhere)
    previousCount = prevItems.length
    previousIncidents = prevItems.filter((i) => i.type === 'Incident' && i.status !== 'COMPLETED').length
    previousPredictive = prevItems.filter((i) => i.type === 'Maintenance prédictive').length
    previousCorrective = prevItems.filter((i) => i.type === 'Maintenance corrective').length
  }

  function trendPercent(current: number, prev: number | null): number | null {
    if (prev === null) return null
    if (prev === 0) return current > 0 ? 100 : 0
    return Math.round(((current - prev) / prev) * 100)
  }

  const todayStr = new Date().toISOString().slice(0, 10)

  const completedDurations = items
    .map((i) => durationMinutes(i.date, i.startTime, i.endTime))
    .filter((d): d is number => d !== null)
  const avg = completedDurations.length ? Math.round(completedDurations.reduce((a, b) => a + b, 0) / completedDurations.length) : null
  const maxDuration = completedDurations.length ? Math.max(...completedDurations) : null

  function fmt(minutes: number | null): string {
    if (minutes === null) return 'Donnée non disponible'
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}h${String(minutes % 60).padStart(2, '0')}`
  }

  function countBy(name: string): number {
    return items.filter((i) => i.type === name).length
  }

  function group(labelGetter: (i: typeof items[number]) => string) {
    const data: Record<string, number> = {}
    for (const item of items) {
      const key = labelGetter(item)
      data[key] = (data[key] || 0) + 1
    }
    return Object.entries(data)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => frenchSort(a.name).localeCompare(frenchSort(b.name)))
  }

  return Response.json({
    today_count: items.filter((i) => i.date.toISOString().slice(0, 10) === todayStr).length,
    open_incidents: items.filter((i) => i.type === 'Incident' && i.status !== 'COMPLETED').length,
    predictive_maintenance: countBy('Maintenance prédictive'),
    corrective_maintenance: countBy('Maintenance corrective'),
    average_duration: fmt(avg),
    max_duration: fmt(maxDuration),
    outages_count: countBy('Coupure programmée'),
    consignations_count: countBy('Consignation'),
    tests_count: countBy('Essai'),
    network_availability: 'Donnée non disponible',
    total_interventions: items.length,
    period,
    date_from: date_from || null,
    date_to: date_to || null,
    previous_count: previousCount,
    trend: trendPercent(items.length, previousCount),
    incidents_trend: trendPercent(items.filter((i) => i.type === 'Incident' && i.status !== 'COMPLETED').length, previousIncidents),
    predictive_trend: trendPercent(countBy('Maintenance prédictive'), previousPredictive),
    corrective_trend: trendPercent(countBy('Maintenance corrective'), previousCorrective),
    by_day: group((i) => i.date.toISOString().slice(0, 10)),
    by_month: group((i) => i.date.toISOString().slice(0, 7)),
    by_substation: group((i) => i.substation.name),
    by_operator: group((i) => i.operator.fullName),
    by_type: group((i) => i.type),
    by_priority: group((i) => i.priority),
    by_status: group((i) => STATUS_LABELS[i.status] || i.status),
  })
  } catch (err) {
    console.error('[dashboard/statistics] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
