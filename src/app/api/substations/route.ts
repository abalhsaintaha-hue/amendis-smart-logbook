import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { frenchSortKey } from '@/lib/reference-data'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
  try {
  const items = await db.substation.findMany()
  const sorted = [...items].sort((a, b) => frenchSortKey(a.name).localeCompare(frenchSortKey(b.name)))
  return Response.json(sorted.map((s) => ({ id: s.id, name: s.name, is_active: s.isActive })))
  } catch (err) {
    console.error('[substations] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
