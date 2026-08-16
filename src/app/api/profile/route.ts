import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { publicUser } from '@/lib/auth'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  try {
  // Fetch user's interventions
  const interventions = await db.intervention.findMany({
    where: { operatorId: user.id },
    include: { substation: true, equipment: true },
    orderBy: { date: 'desc' },
    take: 5,
  })

  const totalInterventions = await db.intervention.count({
    where: { operatorId: user.id },
  })

  // Fetch user's templates
  const totalTemplates = await db.interventionTemplate.count({
    where: { userId: user.id },
  })

  // Fetch user's activity count
  const totalActivities = await db.activityLog.count({
    where: { userId: user.id },
  })

  // Fetch last login activity
  const lastLogin = await db.activityLog.findFirst({
    where: { userId: user.id, action: 'LOGIN' },
    orderBy: { createdAt: 'desc' },
  })

  // Compute stats by status
  const byStatus = await db.intervention.groupBy({
    by: ['status'],
    where: { operatorId: user.id },
    _count: { status: true },
  })

  // Compute stats by type
  const byType = await db.intervention.groupBy({
    by: ['type'],
    where: { operatorId: user.id },
    _count: { type: true },
    orderBy: { _count: { type: 'desc' } },
    take: 5,
  })

  // Recent activities
  const recentActivities = await db.activityLog.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 10,
  })

  return Response.json({
    user: publicUser(user),
    stats: {
      total_interventions: totalInterventions,
      total_templates: totalTemplates,
      total_activities: totalActivities,
      last_login: lastLogin?.createdAt.toISOString() || null,
      by_status: byStatus.map((s) => ({ status: s.status, count: s._count.status })),
      by_type: byType.map((t) => ({ type: t.type, count: t._count.type })),
    },
    recent_interventions: interventions.map((i) => ({
      id: i.id,
      reference: i.interventionReference,
      date: i.date.toISOString().slice(0, 10),
      substation: i.substation.name,
      equipment: i.customEquipment || i.equipment.name,
      type: i.customInterventionType || i.type,
      status: i.status,
      priority: i.priority,
    })),
    recent_activities: recentActivities.map((a) => ({
      id: a.id,
      action: a.action,
      description: a.description,
      created_at: a.createdAt.toISOString(),
    })),
  })
  } catch (err) {
    console.error('[profile] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
