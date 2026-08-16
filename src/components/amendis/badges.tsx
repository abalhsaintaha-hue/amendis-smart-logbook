import { cn } from '@/lib/utils'
import { displayStatus } from '@/lib/api-client'

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    OPEN: { bg: 'bg-sky-50', text: 'text-sky-700', dot: 'bg-sky-500', label: 'Ouverte' },
    IN_PROGRESS: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', label: 'En cours' },
    COMPLETED: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Terminée' },
  }
  const c = config[status] || { bg: 'bg-gray-100', text: 'text-gray-700', dot: 'bg-gray-400', label: displayStatus(status) }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        c.bg, c.text, className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', c.dot)} />
      {c.label}
    </span>
  )
}

export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    Critique: { bg: 'bg-red-100', text: 'text-red-700' },
    'Élevé': { bg: 'bg-orange-100', text: 'text-orange-700' },
    Moyen: { bg: 'bg-amber-100', text: 'text-amber-700' },
    Faible: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  }
  const c = config[priority] || { bg: 'bg-gray-100', text: 'text-gray-700' }
  return (
    <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold', c.bg, c.text, className)}>
      {priority}
    </span>
  )
}

export function RoleBadge({ role, className }: { role: 'CHEF' | 'OPERATOR'; className?: string }) {
  const isChef = role === 'CHEF'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold',
        className,
      )}
      style={isChef ? { backgroundColor: '#1f2429', color: '#fff' } : { backgroundColor: '#e9ecef', color: '#2d343c' }}
    >
      {isChef ? 'Chef' : 'Opérateur'}
    </span>
  )
}
