import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { frenchSortKey } from '@/lib/reference-data'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const q = url.searchParams.get('q') || ''
  try {
  const items = await db.equipment.findMany({ where: { isActive: true } })
  const filtered = q ? items.filter((e) => e.name.toLowerCase().includes(q.toLowerCase())) : items
  const normal = filtered.filter((e) => e.name.toLowerCase() !== 'autre')
    .sort((a, b) => frenchSortKey(a.name).localeCompare(frenchSortKey(b.name)))
  const autres = filtered.filter((e) => e.name.toLowerCase() === 'autre')
  return Response.json([...normal, ...autres].map((e) => ({ id: e.id, name: e.name, is_active: e.isActive })))
  } catch (err) {
    console.error('[equipments GET] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

// POST /api/equipments — Create a new equipment
export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ detail: 'Requête invalide.' }, { status: 400 })
  }

  const name = (body.name || '').trim()
  if (!name) {
    return NextResponse.json({ detail: 'Le nom de l\'équipement est obligatoire.' }, { status: 400 })
  }

  try {
    // Check for duplicate (case-insensitive for SQLite)
    const existing = await db.equipment.findFirst({
      where: { name },
    })
    if (existing) {
      return NextResponse.json(
        { detail: `Un équipement nommé « ${existing.name} » existe déjà.` },
        { status: 409 },
      )
    }

    const equipment = await db.equipment.create({
      data: { name },
    })

    await logActivity({
      userId: user.id,
      action: 'CREATE',
      entityType: 'intervention',
      entityId: equipment.id,
      description: `Équipement créé : ${name}`,
    })

    return NextResponse.json(
      { id: equipment.id, name: equipment.name, is_active: equipment.isActive },
      { status: 201 },
    )
  } catch (err) {
    console.error('[equipments POST] Error:', err)
    return NextResponse.json({ detail: 'Impossible d\'ajouter l\'équipement.' }, { status: 500 })
  }
}
