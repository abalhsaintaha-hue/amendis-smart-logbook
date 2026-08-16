'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  FileText, Plus, Trash2, Search, X, Share2, Lock, RefreshCw, Pencil,
  Building2, Boxes, Flag, ListChecks, MessageSquare, Wrench, Inbox,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PriorityBadge, RoleBadge } from '@/components/amendis/badges'
import { api, type ReferenceData, type InterventionTemplate, type User, type Priority } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return iso
  }
}

export function TemplatesView({
  reference,
  user,
  onUseTemplate,
}: {
  reference: ReferenceData | null
  user: User
  onUseTemplate: (template: InterventionTemplate) => void
}) {
  const [templates, setTemplates] = useState<InterventionTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [editTemplate, setEditTemplate] = useState<InterventionTemplate | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteItem, setDeleteItem] = useState<InterventionTemplate | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchTemplates = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.templates()
      setTemplates(data.items)
    } catch (err) {
      toast.error('Échec du chargement des modèles.', { description: (err as Error).message })
      setTemplates([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTemplates()
  }, [fetchTemplates])

  const filtered = templates.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.description.toLowerCase().includes(search.toLowerCase()) ||
    t.type.toLowerCase().includes(search.toLowerCase())
  )

  const myTemplates = filtered.filter((t) => t.is_owner)
  const sharedTemplates = filtered.filter((t) => !t.is_owner)

  const handleDelete = async () => {
    if (!deleteItem || deleting) return
    setDeleting(true)
    try {
      await api.deleteTemplate(deleteItem.id)
      toast.success('Modèle supprimé avec succès.', { description: deleteItem.name })
      setDeleteOpen(false)
      setDeleteItem(null)
      await fetchTemplates()
    } catch (err) {
      toast.error('Échec de la suppression.', { description: (err as Error).message })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="grid gap-5">
      {/* Header card */}
      <Card className="min-w-0 border-border">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div
              className="flex size-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${AMENDIS}15`, color: AMENDIS }}
            >
              <FileText className="size-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-foreground">Modèles d'intervention</p>
              <p className="text-xs text-muted-foreground">
                {templates.length} modèle{templates.length > 1 ? 's' : ''} • Créez des configurations réutilisables
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un modèle..."
                className="h-9 w-[220px] pl-10"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchTemplates}
              disabled={loading}
              className="size-9"
              aria-label="Actualiser"
              title="Actualiser"
            >
              {loading ? (
                <span className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              ) : (
                <RefreshCw className="size-4" />
              )}
            </Button>
            <Button
              onClick={() => setCreateOpen(true)}
              className="gap-2 font-semibold shadow-sm"
              style={{ backgroundColor: AMENDIS, color: '#fff' }}
            >
              <Plus className="size-4" />
              Nouveau modèle
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loading state */}
      {loading && templates.length === 0 ? (
        <Card className="min-w-0">
          <CardContent className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
            <span className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground" />
            Chargement des modèles...
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="min-w-0">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Inbox className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Aucun modèle trouvé</p>
            <p className="text-xs text-muted-foreground">
              {search ? 'Modifiez votre recherche.' : 'Créez votre premier modèle pour gagner du temps.'}
            </p>
            {!search && (
              <Button
                onClick={() => setCreateOpen(true)}
                className="mt-2 gap-2 text-sm font-semibold"
                style={{ backgroundColor: AMENDIS, color: '#fff' }}
              >
                <Plus className="size-4" />
                Créer un modèle
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* My templates */}
          {myTemplates.length > 0 && (
            <div className="grid gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                <Lock className="size-3.5" />
                Mes modèles ({myTemplates.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {myTemplates.map((t) => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onDelete={(item) => { setDeleteItem(item); setDeleteOpen(true) }}
                    onEdit={(item) => { setEditTemplate(item); setEditOpen(true) }}
                    onUse={onUseTemplate}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Shared templates */}
          {sharedTemplates.length > 0 && (
            <div className="grid gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                <Share2 className="size-3.5" />
                Modèles partagés ({sharedTemplates.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sharedTemplates.map((t) => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onDelete={null}
                    onUse={onUseTemplate}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create dialog */}
      <CreateTemplateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        reference={reference}
        onCreated={() => {
          setCreateOpen(false)
          fetchTemplates()
        }}
      />

      {/* Edit dialog */}
      <EditTemplateDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        reference={reference}
        template={editTemplate}
        onSaved={() => {
          setEditOpen(false)
          setEditTemplate(null)
          fetchTemplates()
        }}
      />

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-red-100">
                <Trash2 className="size-4 text-red-600" />
              </div>
              Supprimer le modèle ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer le modèle{' '}
              <span className="font-semibold text-foreground">{deleteItem?.name}</span> ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="gap-2 bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Suppression...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" />
                  Supprimer
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function TemplateCard({
  template,
  onDelete,
  onEdit,
  onUse,
}: {
  template: InterventionTemplate
  onDelete: ((t: InterventionTemplate) => void) | null
  onEdit: ((t: InterventionTemplate) => void) | null
  onUse: (t: InterventionTemplate) => void
}) {
  return (
    <Card className="group relative flex flex-col overflow-hidden border-border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5">
      <CardHeader className="border-b border-border pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div
                className="flex size-8 shrink-0 items-center justify-center rounded-md"
                style={{ backgroundColor: `${AMENDIS}15`, color: AMENDIS }}
              >
                <FileText className="size-4" />
              </div>
              <CardTitle className="truncate text-base font-bold tracking-tight">{template.name}</CardTitle>
            </div>
          </div>
          {template.is_shared && (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700"
              title="Modèle partagé"
            >
              <Share2 className="size-3" />
              Partagé
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        {/* Description */}
        <p className="line-clamp-2 text-sm text-muted-foreground">{template.description}</p>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {template.substation_name && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Building2 className="size-3 shrink-0" />
              <span className="truncate" title={template.substation_name}>{template.substation_name}</span>
            </div>
          )}
          {template.equipment_name && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Boxes className="size-3 shrink-0" />
              <span className="truncate" title={template.equipment_name}>{template.equipment_name}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <ListChecks className="size-3 shrink-0" />
            <span className="truncate">{template.type}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Flag className="size-3 shrink-0 text-muted-foreground" />
            <PriorityBadge priority={template.priority} />
          </div>
        </div>

        {/* Metadata chips */}
        {(template.actions_taken || template.comments) && (
          <div className="flex flex-wrap gap-1.5">
            {template.actions_taken && (
              <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                <Wrench className="size-2.5" />
                Actions
              </span>
            )}
            {template.comments && (
              <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                <MessageSquare className="size-2.5" />
                Commentaires
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
          <span className="text-[10px] text-muted-foreground">
            Créé le {formatDate(template.created_at)}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onUse(template)}
              className="h-7 gap-1 px-2 text-xs font-semibold"
            >
              <Plus className="size-3" style={{ color: AMENDIS }} />
              Utiliser
            </Button>
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onEdit(template)}
                className="size-7 hover:bg-accent"
                aria-label="Modifier"
                title="Modifier"
              >
                <Pencil className="size-3.5" style={{ color: AMENDIS }} />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(template)}
                className="size-7 hover:bg-red-50"
                aria-label="Supprimer"
                title="Supprimer"
              >
                <Trash2 className="size-3.5 text-red-500" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function CreateTemplateDialog({
  open,
  onOpenChange,
  reference,
  onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  reference: ReferenceData | null
  onCreated: () => void
}) {
  const [name, setName] = useState('')
  const [substationId, setSubstationId] = useState('')
  const [equipmentId, setEquipmentId] = useState('')
  const [priority, setPriority] = useState<Priority>('Moyen')
  const [type, setType] = useState(reference?.types[0] || '')
  const [description, setDescription] = useState('')
  const [actionsTaken, setActionsTaken] = useState('')
  const [comments, setComments] = useState('')
  const [isShared, setIsShared] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const reset = () => {
    setName('')
    setSubstationId('')
    setEquipmentId('')
    setPriority('Moyen')
    setType(reference?.types[0] || '')
    setDescription('')
    setActionsTaken('')
    setComments('')
    setIsShared(false)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setError('')
    if (!name.trim()) { setError('Le nom du modèle est obligatoire.'); return }
    if (!description.trim()) { setError('La description est obligatoire.'); return }
    setSaving(true)
    try {
      await api.createTemplate({
        name: name.trim(),
        substation_id: substationId || null,
        equipment_id: equipmentId || null,
        priority,
        type,
        description: description.trim(),
        actions_taken: actionsTaken.trim() || null,
        comments: comments.trim() || null,
        is_shared: isShared,
      })
      toast.success('Modèle créé avec succès.', { description: name.trim() })
      reset()
      onCreated()
    } catch (err) {
      const msg = (err as Error).message
      setError(msg)
      toast.error('Échec de la création du modèle.', { description: msg })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <FileText className="size-5" style={{ color: AMENDIS }} />
            Nouveau modèle d'intervention
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          {/* Name */}
          <div className="grid gap-1.5">
            <Label htmlFor="tpl-name" className="text-sm font-semibold">Nom du modèle *</Label>
            <Input
              id="tpl-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Maintenance préventive transformateur"
              autoFocus
            />
          </div>

          {/* Reference fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Poste (optionnel)</Label>
              <Select value={substationId} onValueChange={setSubstationId}>
                <SelectTrigger><SelectValue placeholder="Sélectionner un poste" /></SelectTrigger>
                <SelectContent>
                  {reference?.substations.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Équipement (optionnel)</Label>
              <Select value={equipmentId} onValueChange={setEquipmentId}>
                <SelectTrigger><SelectValue placeholder="Sélectionner un équipement" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {reference?.equipments.map((e) => (
                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Type d'intervention *</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {reference?.types.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Priorité *</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {reference?.priorities.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Description */}
          <div className="grid gap-1.5">
            <Label htmlFor="tpl-desc" className="text-sm font-semibold">Description *</Label>
            <Textarea
              id="tpl-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Description de l'intervention type..."
            />
          </div>

          {/* Actions taken */}
          <div className="grid gap-1.5">
            <Label htmlFor="tpl-actions" className="text-sm font-semibold">Actions réalisées (optionnel)</Label>
            <Textarea
              id="tpl-actions"
              value={actionsTaken}
              onChange={(e) => setActionsTaken(e.target.value)}
              rows={2}
              placeholder="Actions standardisées..."
            />
          </div>

          {/* Comments */}
          <div className="grid gap-1.5">
            <Label htmlFor="tpl-comments" className="text-sm font-semibold">Commentaires (optionnel)</Label>
            <Textarea
              id="tpl-comments"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={2}
              placeholder="Remarques complémentaires..."
            />
          </div>

          {/* Shared checkbox */}
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted/30 p-3">
            <Checkbox
              checked={isShared}
              onCheckedChange={(v) => setIsShared(!!v)}
              aria-label="Partager ce modèle"
            />
            <div className="flex-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Share2 className="size-3.5" style={{ color: AMENDIS }} />
                Partager ce modèle avec tous les utilisateurs
              </span>
              <p className="text-xs text-muted-foreground">
                Les modèles partagés sont visibles et utilisables par tous les utilisateurs authentifiés.
              </p>
            </div>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-red-500" />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="gap-2 font-semibold"
              style={{ backgroundColor: AMENDIS, color: '#fff' }}
            >
              {saving ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Création...
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  Créer le modèle
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditTemplateDialog({
  open,
  onOpenChange,
  reference,
  template,
  onSaved,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  reference: ReferenceData | null
  template: InterventionTemplate | null
  onSaved: () => void
}) {
  const [name, setName] = useState('')
  const [substationId, setSubstationId] = useState('')
  const [equipmentId, setEquipmentId] = useState('')
  const [priority, setPriority] = useState<Priority>('Moyen')
  const [type, setType] = useState('')
  const [description, setDescription] = useState('')
  const [actionsTaken, setActionsTaken] = useState('')
  const [comments, setComments] = useState('')
  const [isShared, setIsShared] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (template && open) {
      setName(template.name)
      setSubstationId(template.substation_id || '')
      setEquipmentId(template.equipment_id || '')
      setPriority(template.priority as Priority)
      setType(template.type)
      setDescription(template.description)
      setActionsTaken(template.actions_taken || '')
      setComments(template.comments || '')
      setIsShared(template.is_shared)
      setError('')
    }
  }, [template, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving || !template) return
    setError('')
    if (!name.trim()) { setError('Le nom du modèle est obligatoire.'); return }
    if (!description.trim()) { setError('La description est obligatoire.'); return }
    setSaving(true)
    try {
      await api.updateTemplate(template.id, {
        name: name.trim(),
        substation_id: substationId || null,
        equipment_id: equipmentId || null,
        priority,
        type,
        description: description.trim(),
        actions_taken: actionsTaken.trim() || null,
        comments: comments.trim() || null,
        is_shared: isShared,
      })
      toast.success('Modèle modifié avec succès.', { description: name.trim() })
      onSaved()
    } catch (err) {
      const msg = (err as Error).message
      setError(msg)
      toast.error('Échec de la modification du modèle.', { description: msg })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Pencil className="size-5" style={{ color: AMENDIS }} />
            Modifier le modèle
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="edit-tpl-name" className="text-sm font-semibold">Nom du modèle *</Label>
            <Input
              id="edit-tpl-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Poste (optionnel)</Label>
              <Select value={substationId} onValueChange={setSubstationId}>
                <SelectTrigger><SelectValue placeholder="Sélectionner un poste" /></SelectTrigger>
                <SelectContent>
                  {reference?.substations.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Équipement (optionnel)</Label>
              <Select value={equipmentId} onValueChange={setEquipmentId}>
                <SelectTrigger><SelectValue placeholder="Sélectionner un équipement" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {reference?.equipments.map((e) => (
                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Type d'intervention *</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {reference?.types.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label className="text-sm font-semibold">Priorité *</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {reference?.priorities.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="edit-tpl-desc" className="text-sm font-semibold">Description *</Label>
            <Textarea
              id="edit-tpl-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="edit-tpl-actions" className="text-sm font-semibold">Actions réalisées (optionnel)</Label>
            <Textarea
              id="edit-tpl-actions"
              value={actionsTaken}
              onChange={(e) => setActionsTaken(e.target.value)}
              rows={2}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="edit-tpl-comments" className="text-sm font-semibold">Commentaires (optionnel)</Label>
            <Textarea
              id="edit-tpl-comments"
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={2}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted/30 p-3">
            <Checkbox
              checked={isShared}
              onCheckedChange={(v) => setIsShared(!!v)}
              aria-label="Partager ce modèle"
            />
            <div className="flex-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Share2 className="size-3.5" style={{ color: AMENDIS }} />
                Partager ce modèle avec tous les utilisateurs
              </span>
              <p className="text-xs text-muted-foreground">
                Les modèles partagés sont visibles et utilisables par tous les utilisateurs authentifiés.
              </p>
            </div>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-red-500" />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="gap-2 font-semibold"
              style={{ backgroundColor: AMENDIS, color: '#fff' }}
            >
              {saving ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Pencil className="size-4" />
                  Enregistrer les modifications
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
