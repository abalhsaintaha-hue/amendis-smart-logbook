import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'

export const runtime = 'nodejs'

// GET /api/post-logs — List all post logs (shared access — ALL users see ALL entries)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ detail: 'Non autorisé.' }, { status: 401 })

  const url = new URL(req.url)
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'))
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get('page_size') || '20')))
  const search = url.searchParams.get('search') || ''
  const operatorId = url.searchParams.get('operator_id') || ''
  const substationId = url.searchParams.get('substation_id') || ''
  const dateFrom = url.searchParams.get('date_from') || ''
  const dateTo = url.searchParams.get('date_to') || ''

  const where: any = {}
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { content: { contains: search } },
    ]
  }
  // Filters are optional — default shows ALL entries from ALL operators
  if (operatorId) where.operatorId = operatorId
  if (substationId) where.substationId = substationId
  if (dateFrom || dateTo) {
    where.date = {}
    if (dateFrom) where.date.gte = dateFrom
    if (dateTo) where.date.lte = dateTo
  }

  try {
    const [total, items] = await Promise.all([
      db.postLog.count({ where }),
      db.postLog.findMany({
        where,
        include: {
          operator: { select: { id: true, fullName: true, role: true } },
          substation: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ])

    return NextResponse.json({
      total,
      page,
      page_size: pageSize,
      items: items.map(serializePostLog),
    })
  } catch (err) {
    console.error('[post-logs GET] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

// POST /api/post-logs — Create a new post log entry
export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ detail: 'Non autorisé.' }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const { title, date, time, substation_id, content } = body

  // Validate required fields
  if (!title?.trim()) return NextResponse.json({ detail: 'Le titre est obligatoire.' }, { status: 400 })
  if (!date) return NextResponse.json({ detail: 'La date est obligatoire.' }, { status: 400 })
  if (!time) return NextResponse.json({ detail: "L'heure est obligatoire." }, { status: 400 })
  if (!substation_id) return NextResponse.json({ detail: 'Le poste est obligatoire.' }, { status: 400 })
  if (!content) return NextResponse.json({ detail: 'Le contenu est obligatoire.' }, { status: 400 })

  // Operator is ALWAYS the authenticated user — never trust client-side operator_id
  const operatorId = user.id

  try {
  // Validate substation exists
  const substation = await db.substation.findUnique({ where: { id: substation_id } })
  if (!substation) return NextResponse.json({ detail: 'Le poste sélectionné est introuvable.' }, { status: 422 })

    const entry = await db.postLog.create({
      data: {
        title: title.trim(),
        date,
        time,
        operatorId,
        substationId: substation_id,
        content,
      },
      include: {
        operator: { select: { id: true, fullName: true, role: true } },
        substation: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(serializePostLog(entry), { status: 201 })
  } catch (err) {
    console.error('[post-logs POST] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

function serializePostLog(log: any) {
  return {
    id: log.id,
    title: log.title,
    date: log.date,
    time: log.time,
    operator_id: log.operatorId,
    substation_id: log.substationId,
    content: log.content,
    operator: {
      id: log.operator.id,
      full_name: log.operator.fullName,
      role: log.operator.role,
    },
    substation: log.substation,
    created_at: log.createdAt instanceof Date ? log.createdAt.toISOString() : log.createdAt,
    updated_at: log.updatedAt instanceof Date ? log.updatedAt.toISOString() : log.updatedAt,
  }
}
