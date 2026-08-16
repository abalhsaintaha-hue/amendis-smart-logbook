'use client'

import { useMemo } from 'react'
import { cn } from '@/lib/utils'

export function passwordStrength(password: string): { label: string; score: number; color: string } {
  if (!password) return { label: '', score: 0, color: '' }
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ]
  const score = checks.filter(Boolean).length
  if (score <= 2) return { label: 'Faible', score: 1, color: 'bg-red-500' }
  if (score === 3) return { label: 'Moyen', score: 2, color: 'bg-amber-500' }
  if (score === 4) return { label: 'Fort', score: 3, color: 'bg-emerald-500' }
  return { label: 'Très fort', score: 4, color: 'bg-emerald-600' }
}

export function PasswordStrength({ password }: { password: string }) {
  const s = useMemo(() => passwordStrength(password), [password])
  if (!password) return null
  const labelColor = s.score === 1 ? 'text-red-600' : s.score === 2 ? 'text-amber-600' : 'text-emerald-600'
  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-all duration-300',
              i <= s.score ? s.color : 'bg-muted',
            )}
          />
        ))}
      </div>
      <span className={cn('text-xs font-semibold tabular-nums', labelColor)}>{s.label}</span>
    </div>
  )
}
