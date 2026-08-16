'use client'

import { useState, useEffect } from 'react'
import { Save, Search, AlertCircle, FileText, Clock, User, Building2, Boxes, Tag, Flag, ListChecks, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api, type ReferenceData, type User, type Intervention, type InterventionPayload, type InterventionTemplate, type Priority, type Status } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

export function InterventionForm({
  reference,
  user,
  editing,
  template,
  onDone,
  onError,
}: {
  reference: ReferenceData
  user: User
  editing: Intervention | null
  template: InterventionTemplate | null
  onDone: () => void
  onError: (msg: string) => void
}) {
  const isEdit = !!editing
  const [saving, setSaving] = useState(false)
  const [equipmentSearch, setEquipmentSearch] = useState('')

  const [form, setForm] = useState({
    date: editing?.date || new Date().toISOString().slice(0, 10),
    start_time: editing?.start_time || new Date().toTimeString().slice(0, 5),
    end_time: editing?.end_time || '',
    operator_id: editing?.operator_id || user.id,
    substation_id: editing?.substation_id || template?.substation_id || reference.substations[0]?.id || '',
    equipment_id: editing?.equipment_id || template?.equipment_id || reference.equipments[0]?.id || '',
    priority: (editing?.priority || template?.priority || 'Moyen') as Priority,
    type: editing?.type || template?.type || reference.types[0],
    custom_equipment: editing?.custom_equipment || '',
    custom_intervention_type: editing?.custom_intervention_type || '',
    description: editing?.description || template?.description || '',
    actions_taken: editing?.actions_taken || template?.actions_taken || '',
    status: (editing?.status || 'OPEN') as Status,
    comments: editing?.comments || template?.comments || '',
  })

  useEffect(() => {
    if (editing) {
      setForm({
        date: editing.date,
        start_time: editing.start_time,
        end_time: editing.end_time || '',
        operator_id: editing.operator_id,
        substation_id: editing.substation_id,
        equipment_id: editing.equipment_id,
        priority: editing.priority,
        type: editing.type,
        custom_equipment: editing.custom_equipment || '',
        custom_intervention_type: editing.custom_intervention_type || '',
        description: editing.description,
        actions_taken: editing.actions_taken || '',
        status: editing.status,
        comments: editing.comments || '',
      })
    }
  }, [editing])

  // Apply template when it changes (new intervention from template)
  useEffect(() => {
    if (template && !editing) {
      setForm((f) => ({
        ...f,
        substation_id: template.substation_id || f.substation_id,
        equipment_id: template.equipment_id || f.equipment_id,
        priority: (template.priority || f.priority) as Priority,
        type: template.type || f.type,
        description: template.description || f.description,
        actions_taken: template.actions_taken || f.actions_taken,
        comments: template.comments || f.comments,
      }))
    }
  }, [template, editing])

  const selectedEquipment = reference.equipments.find((e) => e.id === form.equipment_id)
  const isAutreEquipment = selectedEquipment?.name === 'Autre'
  const isAutreType = form.type === 'Autre'
  const filteredEquipments = reference.equipments.filter(
    (e) => e.name.toLowerCase().includes(equipmentSearch.toLowerCase()) || e.name === 'Autre',
  )

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function validate(): string | null {
    if (!form.date) return 'Ce champ est obligatoire.'
    if (!form.start_time) return "L'heure de début est obligatoire."
    if (form.end_time && form.end_time < form.start_time) return "L'heure de fin doit être postérieure à l'heure de début."
    if (!form.operator_id) return 'Opérateur invalide.'
    if (!form.substation_id) return 'Poste invalide.'
    if (!form.equipment_id) return 'Équipement invalide.'
    if (isAutreEquipment && !form.custom_equipment.trim()) return "Préciser l'équipement est obligatoire."
    if (isAutreType && !form.custom_intervention_type.trim()) return "Préciser le type d'intervention est obligatoire."
    if (!form.description.trim()) return 'La description est obligatoire.'
    return null
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    const err = validate()
    if (err) {
      onError(err)
      return
    }
    setSaving(true)
    const payload: InterventionPayload = {
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time || null,
      operator_id: form.operator_id,
      substation_id: form.substation_id,
      equipment_id: form.equipment_id,
      priority: form.priority,
      type: form.type,
      custom_equipment: isAutreEquipment ? form.custom_equipment.trim() : null,
      custom_intervention_type: isAutreType ? form.custom_intervention_type.trim() : null,
      description: form.description.trim(),
      actions_taken: form.actions_taken.trim() || null,
      status: form.status,
      comments: form.comments.trim() || null,
    }
    try {
      if (isEdit && editing) {
        await api.updateIntervention(editing.id, payload)
        toast.success('Intervention mise à jour avec succès.', { description: editing.intervention_reference })
      } else {
        const created = await api.createIntervention(payload)
        toast.success('Intervention créée avec succès.', { description: created.intervention_reference })
      }
      onDone()
    } catch (err) {
      const msg = (err as Error).message
      onError(msg)
      toast.error('Échec de l\'enregistrement.', { description: msg })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      {/* Template banner */}
      {template && !editing && (
        <div
          className="flex items-center gap-3 rounded-xl border border-border p-4 animate-fade-in"
          style={{ backgroundColor: `${AMENDIS}08` }}
        >
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${AMENDIS}15`, color: AMENDIS }}
          >
            <FileText className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">
              Modèle appliqué : {template.name}
            </p>
            <p className="text-xs text-muted-foreground">
              Les champs ont été pré-remplis à partir du modèle. Vous pouvez les modifier avant l'enregistrement.
            </p>
          </div>
        </div>
      )}

      {/* Section 1: General info */}
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <FileText className="size-5" style={{ color: AMENDIS }} />
            Informations générales
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Référence intervention" icon={Tag}>
            <Input value={editing?.intervention_reference ?? 'Générée automatiquement'} disabled className="bg-muted/50 font-mono text-xs" />
          </Field>
          <Field label="Date" icon={Clock} required>
            <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Heure de début" icon={Clock} required>
            <Input type="time" value={form.start_time} onChange={(e) => set('start_time', e.target.value)} />
          </Field>
          <Field label="Heure de fin" icon={Clock}>
            <Input type="time" value={form.end_time} onChange={(e) => set('end_time', e.target.value)} />
          </Field>
          <Field label="Opérateur" icon={User} required>
            <div className="relative">
              <Input
                value={user.full_name}
                disabled
                readOnly
                className="bg-muted/50 pr-9 cursor-not-allowed"
                title="Opérateur automatiquement associé à votre compte"
              />
              <Lock
                className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/60"
                aria-hidden
              />
            </div>
          </Field>
          <Field label="Poste" icon={Building2} required>
            <Select value={form.substation_id} onValueChange={(v) => set('substation_id', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {reference.substations.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {/* Equipment search */}
          <Field label="Recherche équipement" icon={Search}>
            <Input
              value={equipmentSearch}
              onChange={(e) => setEquipmentSearch(e.target.value)}
              placeholder="Rechercher un équipement"
            />
          </Field>
          <Field label="Équipement" icon={Boxes} required>
            <Select value={form.equipment_id} onValueChange={(v) => set('equipment_id', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">
                {filteredEquipments.map((eq) => (
                  <SelectItem key={eq.id} value={eq.id}>{eq.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Type d'intervention" icon={ListChecks} required>
            <Select value={form.type} onValueChange={(v) => set('type', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {reference.types.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {isAutreEquipment && (
            <Field label="Préciser l'équipement" icon={Boxes} required>
              <Input value={form.custom_equipment} onChange={(e) => set('custom_equipment', e.target.value)} placeholder="Nom de l'équipement" />
            </Field>
          )}
          {isAutreType && (
            <Field label="Préciser le type d'intervention" icon={ListChecks} required>
              <Input value={form.custom_intervention_type} onChange={(e) => set('custom_intervention_type', e.target.value)} placeholder="Type personnalisé" />
            </Field>
          )}

          <Field label="Priorité" icon={Flag} required>
            <Select value={form.priority} onValueChange={(v) => set('priority', v as Priority)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {reference.priorities.map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Statut" icon={ListChecks} required>
            <Select value={form.status} onValueChange={(v) => set('status', v as Status)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {reference.statuses.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </CardContent>
      </Card>

      {/* Section 2: Description */}
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <FileText className="size-5" style={{ color: AMENDIS }} />
            Description & observations
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 p-6">
          <Field label="Description de l'intervention" required>
            <Textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={4}
              placeholder="Décrivez l'intervention réalisée..."
            />
          </Field>
          <Field label="Actions réalisées">
            <Textarea
              value={form.actions_taken}
              onChange={(e) => set('actions_taken', e.target.value)}
              rows={3}
              placeholder="Détaillez les actions effectuées..."
            />
          </Field>
          <Field label="Commentaires / Observations">
            <Textarea
              value={form.comments}
              onChange={(e) => set('comments', e.target.value)}
              rows={3}
              placeholder="Remarques complémentaires..."
            />
          </Field>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button type="submit" disabled={saving} className="gap-2 font-semibold shadow-sm transition-all hover:shadow-md active:scale-[0.98] disabled:opacity-70" style={{ backgroundColor: AMENDIS, color: '#fff' }}>
          {saving ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Enregistrement...
            </>
          ) : (
            <>
              <Save className="size-4" />
              {isEdit ? 'Mettre à jour' : 'Enregistrer'}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

function Field({ label, icon: Icon, required, children }: { label: string; icon?: any; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
        {Icon && <Icon className="size-3.5 text-muted-foreground" />}
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  )
}
