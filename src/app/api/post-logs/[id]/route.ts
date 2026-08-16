import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'

export const runtime = 'nodejs'

// GET /api/post-logs/[id] — Get a single post log entry
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ detail: 'Non autorisé.' }, { status: 401 })

  const { id } = await params
  try {
  const entry = await db.postLog.findUnique({
    where: { id },
    include: {
      operator: { select: { id: true, fullName: true, role: true } },
      substation: { select: { id: true, name: true } },
    },
  })

  if (!entry) return NextResponse.json({ detail: 'Note non trouvée.' }, { status: 404 })

  return NextResponse.json(serializePostLog(entry))
  } catch (err) {
    console.error('[post-logs/[id] GET] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

// PUT /api/post-logs/[id] — Update a post log entry
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ detail: 'Non autorisé.' }, { status: 401 })

  const { id } = await params

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const { title, date, time, substation_id, content } = body

  try {
  const existing = await db.postLog.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ detail: 'Note non trouvée.' }, { status: 404 })

  // Validate substation if being updated
  if (substation_id && substation_id !== existing.substationId) {
    const sub = await db.substation.findUnique({ where: { id: substation_id } })
    if (!sub) return NextResponse.json({ detail: 'Le poste sélectionné est introuvable.' }, { status: 422 })
  }

    const entry = await db.postLog.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(date !== undefined && { date }),
        ...(time !== undefined && { time }),
        ...(substation_id !== undefined && { substationId: substation_id }),
        ...(content !== undefined && { content }),
      },
      include: {
        operator: { select: { id: true, fullName: true, role: true } },
        substation: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(serializePostLog(entry))
  } catch (err) {
    console.error('[post-logs/[id] PUT] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

// DELETE /api/post-logs/[id] — Delete a post log entry
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ detail: 'Non autorisé.' }, { status: 401 })

  const { id } = await params
  try {
  const existing = await db.postLog.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ detail: 'Note non trouvée.' }, { status: 404 })

    await db.postLog.delete({ where: { id } })
    return NextResponse.json({ message: 'Note supprimée.' })
  } catch (err) {
    console.error('[post-logs/[id] DELETE] Error:', err)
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
