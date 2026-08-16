import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { publicUser } from '@/lib/auth'
import { frenchSortKey } from '@/lib/reference-data'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })
  try {
  const users = await db.user.findMany()
  const sorted = [...users].sort((a, b) => frenchSortKey(a.fullName).localeCompare(frenchSortKey(b.fullName)))
  return Response.json(sorted.map(publicUser))
  } catch (err) {
    console.error('[users] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
