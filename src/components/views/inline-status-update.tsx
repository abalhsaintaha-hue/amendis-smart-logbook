'use client'

import { useState, useEffect, useRef } from 'react'
import { Check, ChevronDown, Loader2 } from 'lucide-react'
import { StatusBadge } from '@/components/amendis/badges'
import { api, type Intervention, type Status } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const AMENDIS = '#c8202f'

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'OPEN', label: 'Ouverte' },
  { value: 'IN_PROGRESS', label: 'En cours' },
  { value: 'COMPLETED', label: 'Terminée' },
]

export function InlineStatusUpdate({
  item,
  onUpdated,
}: {
  item: Intervention
  onUpdated: (item: Intervention) => void
}) {
  const [open, setOpen] = useState(false)
  const [updating, setUpdating] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  const handleChange = async (newStatus: Status) => {
    if (newStatus === item.status || updating) {
      setOpen(false)
      return
    }
    setUpdating(true)
    try {
      const updated = await api.updateInterventionStatus(item.id, newStatus)
      onUpdated(updated)
      toast.success('Statut mis à jour avec succès.', {
        description: `${item.intervention_reference} → ${STATUS_OPTIONS.find((s) => s.value === newStatus)?.label}`,
      })
      setOpen(false)
    } catch (err) {
      toast.error('Échec de la mise à jour du statut.', { description: (err as Error).message })
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className="group inline-flex items-center gap-1 rounded-full transition-all hover:ring-2 hover:ring-amendis/20"
        style={{ ['--tw-ring-color' as any]: `${AMENDIS}33` }}
        aria-label="Changer le statut"
        title="Cliquez pour changer le statut"
        disabled={updating}
      >
        <span className={cn(updating && 'opacity-60')}>
          <StatusBadge status={item.status} />
        </span>
        <ChevronDown
          className={cn(
            'size-3 text-muted-foreground transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-1 min-w-[180px] animate-scale-in rounded-lg border border-border bg-card p-1 shadow-xl shadow-black/10"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Changer le statut
          </p>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleChange(opt.value)}
              disabled={updating}
              className={cn(
                'flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-accent',
                opt.value === item.status && 'bg-accent/50',
              )}
            >
              <div className="flex items-center gap-2">
                <StatusBadge status={opt.value} />
                <span className="text-xs text-muted-foreground">{opt.label}</span>
              </div>
              {opt.value === item.status && (
                <Check className="size-3.5" style={{ color: AMENDIS }} />
              )}
              {updating && opt.value !== item.status && (
                <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
