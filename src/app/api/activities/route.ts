import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { serializeActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const action = url.searchParams.get('action') || undefined
  const entityType = url.searchParams.get('entity_type') || undefined
  const date_from = url.searchParams.get('date_from') || undefined
  const date_to = url.searchParams.get('date_to') || undefined
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10))
  const page_size = Math.min(100, Math.max(1, parseInt(url.searchParams.get('page_size') || '20', 10)))

  const where: any = {}
  if (action) where.action = action
  if (entityType) where.entityType = entityType
  if (date_from || date_to) {
    where.createdAt = {}
    if (date_from) where.createdAt.gte = new Date(date_from + 'T00:00:00.000Z')
    if (date_to) where.createdAt.lte = new Date(date_to + 'T23:59:59.999Z')
  }

  try {
  const [items, total] = await Promise.all([
    db.activityLog.findMany({
      where,
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * page_size,
      take: page_size,
    }),
    db.activityLog.count({ where }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / page_size))

  return Response.json({
    total,
    returned: items.length,
    page,
    page_size,
    total_pages: totalPages,
    items: items.map(serializeActivity),
  })
  } catch (err) {
    console.error('[activities] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
