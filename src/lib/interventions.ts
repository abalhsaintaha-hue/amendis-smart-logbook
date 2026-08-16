import { db } from '@/lib/db'
import { INTERVENTION_TYPES } from '@/lib/reference-data'
import { Prisma } from '@prisma/client'

export interface InterventionFilter {
  search?: string
  operator_id?: string
  substation_id?: string
  equipment_id?: string
  type?: string
  priority?: string
  status?: string
  date_from?: string
  date_to?: string
}

export function buildInterventionWhere(filter: InterventionFilter) {
  const where: Prisma.InterventionWhereInput = {}

  if (filter.search) {
    where.OR = [
      { interventionReference: { contains: filter.search } },
      { description: { contains: filter.search } },
      { actionsTaken: { contains: filter.search } },
      { comments: { contains: filter.search } },
      { operator: { fullName: { contains: filter.search } } },
      { equipment: { name: { contains: filter.search } } },
    ]
  }
  if (filter.operator_id) where.operatorId = filter.operator_id
  if (filter.substation_id) where.substationId = filter.substation_id
  if (filter.equipment_id) where.equipmentId = filter.equipment_id
  if (filter.type) where.type = filter.type
  if (filter.priority) where.priority = filter.priority
  if (filter.status) where.status = filter.status
  if (filter.date_from || filter.date_to) {
    where.date = {}
    if (filter.date_from) where.date.gte = new Date(filter.date_from)
    if (filter.date_to) where.date.lte = new Date(filter.date_to + 'T23:59:59.999Z')
  }

  return where
}

export function formatDuration(start: string, end: string | null | undefined): string {
  if (!end) return 'En cours'
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const minutes = eh * 60 + em - (sh * 60 + sm)
  if (minutes < 0) return 'En cours'
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}h${String(minutes % 60).padStart(2, '0')}`
}

export function durationMinutes(date: Date, start: string, end: string | null | undefined): number | null {
  if (!end) return null
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const startDt = new Date(date)
  startDt.setHours(sh, sm, 0, 0)
  const endDt = new Date(date)
  endDt.setHours(eh, em, 0, 0)
  const diff = Math.floor((endDt.getTime() - startDt.getTime()) / 60000)
  return diff >= 0 ? diff : null
}

export async function nextReference(year: number): Promise<string> {
  const prefix = `INT-${year}-`
  const last = await db.intervention.findFirst({
    where: { interventionReference: { startsWith: prefix } },
    orderBy: { interventionReference: 'desc' },
  })
  const num = last ? parseInt(last.interventionReference.split('-').pop() || '0', 10) + 1 : 1
  return `${prefix}${String(num).padStart(6, '0')}`
}

export function validatePayload(payload: {
  operator_id: string
  substation_id: string
  equipment_id: string
  type: string
  custom_equipment?: string | null
  custom_intervention_type?: string | null
}) {
  if (!INTERVENTION_TYPES.includes(payload.type)) {
    return "Type d'intervention invalide."
  }
  return null
}

export async function serializeIntervention(item: Awaited<ReturnType<typeof fetchIntervention>>) {
  return {
    id: item.id,
    intervention_reference: item.interventionReference,
    date: item.date.toISOString().slice(0, 10),
    start_time: item.startTime,
    end_time: item.endTime,
    operator_id: item.operatorId,
    substation_id: item.substationId,
    equipment_id: item.equipmentId,
    priority: item.priority,
    type: item.type,
    custom_equipment: item.customEquipment,
    custom_intervention_type: item.customInterventionType,
    description: item.description,
    actions_taken: item.actionsTaken,
    status: item.status,
    comments: item.comments,
    created_at: item.createdAt.toISOString(),
    updated_at: item.updatedAt.toISOString(),
    duration: formatDuration(item.startTime, item.endTime),
    operator: {
      id: item.operator.id,
      first_name: item.operator.firstName,
      last_name: item.operator.lastName,
      full_name: item.operator.fullName,
      login_id: item.operator.loginId,
      username: item.operator.username,
      role: item.operator.role,
      is_active: item.operator.isActive,
      created_at: item.operator.createdAt.toISOString(),
    },
    substation: { id: item.substation.id, name: item.substation.name, is_active: item.substation.isActive },
    equipment: { id: item.equipment.id, name: item.equipment.name, is_active: item.equipment.isActive },
  }
}

export function fetchIntervention(id: string) {
  return db.intervention.findUnique({
    where: { id },
    include: { operator: true, substation: true, equipment: true },
  })
}

export function fetchInterventions(where: Prisma.InterventionWhereInput, opts: { skip?: number; take?: number } = {}) {
  return db.intervention.findMany({
    where,
    include: { operator: true, substation: true, equipment: true },
    orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    skip: opts.skip,
    take: opts.take,
  })
}

export function frenchSort(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}
