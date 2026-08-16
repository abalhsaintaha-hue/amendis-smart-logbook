'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { StatusBadge, PriorityBadge, RoleBadge } from '@/components/amendis/badges'
import {
  Calendar, Clock, User, Building2, Boxes, Tag, Flag, ListChecks,
  FileText, Wrench, MessageSquare, Hash, Pencil, Trash2, Copy,
} from 'lucide-react'
import { api, type Intervention } from '@/lib/api-client'

const AMENDIS = '#c8202f'

export function InterventionDetailDialog({
  intervention,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onDuplicated,
}: {
  intervention: Intervention | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onEdit: (item: Intervention) => void
  onDelete: (item: Intervention) => void
  onDuplicated: () => void
}) {
  const [duplicating, setDuplicating] = useState(false)

  if (!intervention) return null

  const handleDuplicate = async () => {
    if (duplicating) return
    setDuplicating(true)
    try {
      const duplicated = await api.duplicateIntervention(intervention.id)
      toast.success('Intervention dupliquée avec succès.', {
        description: `Nouvelle référence : ${duplicated.intervention_reference}`,
      })
      onOpenChange(false)
      onDuplicated()
    } catch (err) {
      toast.error('Échec de la duplication.', { description: (err as Error).message })
    } finally {
      setDuplicating(false)
    }
  }

  const infoRows: { icon: any; label: string; value: React.ReactNode }[] = [
    { icon: Hash, label: 'Référence', value: <span className="font-mono text-xs font-semibold">{intervention.intervention_reference}</span> },
    { icon: Calendar, label: 'Date', value: intervention.date },
    { icon: Clock, label: 'Heure de début', value: intervention.start_time },
    { icon: Clock, label: 'Heure de fin', value: intervention.end_time || 'En cours' },
    { icon: Clock, label: 'Durée', value: <span className="font-mono font-semibold">{intervention.duration}</span> },
    { icon: User, label: 'Opérateur', value: intervention.operator.full_name },
    { icon: Building2, label: 'Poste', value: intervention.substation.name },
    { icon: Boxes, label: 'Équipement', value: intervention.custom_equipment || intervention.equipment.name },
    { icon: ListChecks, label: "Type d'intervention", value: intervention.custom_intervention_type || intervention.type },
    { icon: Flag, label: 'Priorité', value: <PriorityBadge priority={intervention.priority} /> },
    { icon: Tag, label: 'Statut', value: <StatusBadge status={intervention.status} /> },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <DialogTitle className="flex items-center gap-2 text-xl font-bold tracking-tight">
                <FileText className="size-5" style={{ color: AMENDIS }} />
                Détails de l'intervention
              </DialogTitle>
              <p className="mt-1 font-mono text-sm text-muted-foreground">{intervention.intervention_reference}</p>
            </div>
            <StatusBadge status={intervention.status} />
          </div>
        </DialogHeader>

        {/* Operator card */}
        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-4">
          <div
            className="flex size-11 items-center justify-center rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: AMENDIS }}
          >
            {intervention.operator.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">{intervention.operator.full_name}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <RoleBadge role={intervention.operator.role} />
              <span className="text-xs text-muted-foreground">{intervention.operator.login_id || intervention.operator.username}</span>
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          {infoRows.slice(1).map((row, i) => {
            const Icon = row.icon
            return (
              <div key={i} className="flex flex-col gap-1">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Icon className="size-3" />
                  {row.label}
                </span>
                <span className="text-sm font-medium text-foreground">{row.value}</span>
              </div>
            )
          })}
        </div>

        <Separator />

        {/* Description */}
        {intervention.description && (
          <div className="grid gap-1.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <FileText className="size-4" style={{ color: AMENDIS }} />
              Description de l'intervention
            </span>
            <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
              {intervention.description}
            </p>
          </div>
        )}

        {/* Actions taken */}
        {intervention.actions_taken && (
          <div className="grid gap-1.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Wrench className="size-4" style={{ color: AMENDIS }} />
              Actions réalisées
            </span>
            <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
              {intervention.actions_taken}
            </p>
          </div>
        )}

        {/* Comments */}
        {intervention.comments && (
          <div className="grid gap-1.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <MessageSquare className="size-4" style={{ color: AMENDIS }} />
              Commentaires / Observations
            </span>
            <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
              {intervention.comments}
            </p>
          </div>
        )}

        {/* Meta */}
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <span>Créée le : {new Date(intervention.created_at).toLocaleString('fr-FR')}</span>
          <span className="text-right">Modifiée le : {new Date(intervention.updated_at).toLocaleString('fr-FR')}</span>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false)
              onDelete(intervention)
            }}
            className="gap-2 font-semibold text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="size-4" />
            Supprimer
          </Button>
          <Button
            variant="outline"
            onClick={handleDuplicate}
            disabled={duplicating}
            className="gap-2 font-semibold transition-all hover:bg-accent"
          >
            {duplicating ? (
              <span className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground" />
            ) : (
              <Copy className="size-4" style={{ color: AMENDIS }} />
            )}
            Dupliquer
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false)
              onEdit(intervention)
            }}
            className="gap-2 font-semibold"
            style={{ backgroundColor: AMENDIS, color: '#fff' }}
          >
            <Pencil className="size-4" />
            Modifier
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
