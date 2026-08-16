import { db } from '@/lib/db'

export type ActivityAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'STATUS_CHANGE'
  | 'EXPORT'
  | 'BACKUP'
  | 'REGISTER'
  | 'PASSWORD_CHANGE'

export type EntityType =
  | 'intervention'
  | 'user'
  | 'backup'
  | 'export'
  | 'auth'

interface LogActivityParams {
  userId: string
  action: ActivityAction
  entityType: EntityType
  entityId?: string
  description: string
  metadata?: Record<string, any>
}

export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    await db.activityLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        description: params.description,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    })
  } catch (e) {
    // Silent fail - activity logging should not break the main operation
    console.error('Failed to log activity:', e)
  }
}

export function serializeActivity(a: any) {
  return {
    id: a.id,
    user_id: a.userId,
    action: a.action,
    entity_type: a.entityType,
    entity_id: a.entityId,
    description: a.description,
    metadata: (() => { try { return a.metadata ? JSON.parse(a.metadata) : null } catch { return a.metadata } })(),
    created_at: a.createdAt instanceof Date ? a.createdAt.toISOString() : a.createdAt,
    user: a.user ? {
      id: a.user.id,
      full_name: a.user.fullName,
      role: a.user.role,
    } : null,
  }
}
