import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { INTERVENTION_TYPES, PRIORITIES, STATUS_OPTIONS, frenchSortKey } from '@/lib/reference-data'
import { publicUser } from '@/lib/auth'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  try {
  const [users, substations, equipments] = await Promise.all([
    db.user.findMany({ where: { isActive: true }, orderBy: { fullName: 'asc' } }),
    db.substation.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    db.equipment.findMany({ where: { isActive: true } }),
  ])

  // Sort with French rules, "Autre" last for equipments
  const sortedUsers = [...users].sort((a, b) => frenchSortKey(a.fullName).localeCompare(frenchSortKey(b.fullName)))
  const sortedSubstations = [...substations].sort((a, b) => frenchSortKey(a.name).localeCompare(frenchSortKey(b.name)))
  const normalEq = equipments.filter((e) => e.name.toLowerCase() !== 'autre')
    .sort((a, b) => frenchSortKey(a.name).localeCompare(frenchSortKey(b.name)))
  const autreEq = equipments.filter((e) => e.name.toLowerCase() === 'autre')
  const sortedEquipments = [...normalEq, ...autreEq]

  return Response.json({
    users: sortedUsers.map((u) => ({ ...publicUser(u) })),
    substations: sortedSubstations.map((s) => ({ id: s.id, name: s.name, is_active: s.isActive })),
    equipments: sortedEquipments.map((e) => ({ id: e.id, name: e.name, is_active: e.isActive })),
    types: INTERVENTION_TYPES,
    priorities: PRIORITIES,
    statuses: STATUS_OPTIONS,
  })
  } catch (err) {
    console.error('[reference] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
