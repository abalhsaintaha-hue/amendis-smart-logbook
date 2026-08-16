'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Download, FileDown, Pencil, Filter, X, ChevronLeft, ChevronRight, Inbox, Eye, Trash2, FileText, CheckSquare, Settings2, RefreshCw, UserCog } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { StatusBadge, PriorityBadge } from '@/components/amendis/badges'
import { InterventionDetailDialog } from '@/components/views/intervention-detail-dialog'
import { InlineStatusUpdate } from '@/components/views/inline-status-update'
import { ExportDialog } from '@/components/views/export-dialog'
import { api, type ReferenceData, type Intervention } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'
const PAGE_SIZE = 15

interface Filters {
  search: string
  operator_id: string
  substation_id: string
  type: string
  priority: string
  status: string
  date_from: string
  date_to: string
}

const EMPTY_FILTERS: Filters = {
  search: '', operator_id: '', substation_id: '', type: '', priority: '', status: '', date_from: '', date_to: '',
}

export function HistoryView({
  reference,
  interventions,
  reload,
  onEdit,
}: {
  reference: ReferenceData
  interventions: Intervention[]
  reload: () => void
  onEdit: (item: Intervention) => void
}) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [visible, setVisible] = useState<Intervention[]>(interventions)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null)
  const [page, setPage] = useState(1)

  // Detail dialog
  const [detailItem, setDetailItem] = useState<Intervention | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  // Delete confirmation (single)
  const [deleteItem, setDeleteItem] = useState<Intervention | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Batch selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Export customization dialog
  const [exportDialogOpen, setExportDialogOpen] = useState(false)

  useEffect(() => {
    setVisible(interventions)
    setPage(1)
    setSelectedIds(new Set())
  }, [interventions])

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }))

  const apply = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const query = params.toString() ? `?${params.toString()}` : ''
      const data = await api.interventions(query)
      setVisible(data.items)
      setPage(1)
    } catch {
      toast.error('Une erreur est survenue lors de la recherche.')
    } finally {
      setLoading(false)
    }
  }, [filters])

  const clear = async () => {
    setFilters(EMPTY_FILTERS)
    await reload()
    setPage(1)
  }

  const exportExcel = async () => {
    if (exporting) return
    setExporting('excel')
    try {
      await api.exportExcel()
      toast.success('Export Excel généré avec succès.', { description: 'Historique_Interventions_Amendis.xlsx' })
    } catch (err) {
      toast.error("Échec de l'export Excel.", { description: (err as Error).message })
    } finally {
      setExporting(null)
    }
  }
  const exportPdf = async () => {
    if (exporting) return
    setExporting('pdf')
    try {
      await api.exportPdf()
      toast.success('Export PDF généré avec succès.', { description: 'Rapport_Interventions_Amendis.pdf' })
    } catch (err) {
      toast.error("Échec de l'export PDF.", { description: (err as Error).message })
    } finally {
      setExporting(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteItem || deleting) return
    setDeleting(true)
    try {
      await api.deleteIntervention(deleteItem.id)
      toast.success('Intervention supprimée avec succès.', { description: deleteItem.intervention_reference })
      setDeleteOpen(false)
      setDeleteItem(null)
      await reload()
    } catch (err) {
      toast.error('Échec de la suppression.', { description: (err as Error).message })
    } finally {
      setDeleting(false)
    }
  }

  const openDetail = (item: Intervention) => {
    setDetailItem(item)
    setDetailOpen(true)
  }

  const openDelete = (item: Intervention) => {
    setDeleteItem(item)
    setDeleteOpen(true)
  }

  // Batch operations
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      const allSelected = paginatedItems.every((item) => next.has(item.id))
      if (allSelected) {
        paginatedItems.forEach((item) => next.delete(item.id))
      } else {
        paginatedItems.forEach((item) => next.add(item.id))
      }
      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const handleBulkDelete = async () => {
    if (bulkDeleting || selectedIds.size === 0) return
    setBulkDeleting(true)
    try {
      const result = await api.bulkDelete([...selectedIds])
      toast.success(`${result.count} intervention(s) supprimée(s) avec succès.`)
      setBulkDeleteOpen(false)
      clearSelection()
      await reload()
    } catch (err) {
      toast.error('Échec de la suppression en lot.', { description: (err as Error).message })
    } finally {
      setBulkDeleting(false)
    }
  }

  const handleBulkExport = async (format: 'excel' | 'pdf') => {
    if (exporting) return
    setExporting(format)
    try {
      const ids = [...selectedIds]
      if (format === 'excel') await api.exportExcel({ ids })
      else await api.exportPdf({ ids })
      toast.success(`Export ${format.toUpperCase()} généré pour ${selectedIds.size} intervention(s).`)
    } catch (err) {
      toast.error(`Échec de l'export ${format.toUpperCase()}.`, { description: (err as Error).message })
    } finally {
      setExporting(null)
    }
  }

  const [bulkStatusLoading, setBulkStatusLoading] = useState(false)
  const handleBulkStatusChange = async (newStatus: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED') => {
    if (bulkStatusLoading || selectedIds.size === 0) return
    setBulkStatusLoading(true)
    try {
      const result = await api.bulkStatusChange([...selectedIds], newStatus)
      toast.success(result.message)
      clearSelection()
      await reload()
    } catch (err) {
      toast.error('Échec du changement de statut en lot.', { description: (err as Error).message })
    } finally {
      setBulkStatusLoading(false)
    }
  }

  const [bulkAssignLoading, setBulkAssignLoading] = useState(false)
  const handleBulkAssign = async (operatorId: string) => {
    if (bulkAssignLoading || selectedIds.size === 0) return
    setBulkAssignLoading(true)
    try {
      const result = await api.bulkAssign([...selectedIds], operatorId)
      toast.success(result.message)
      clearSelection()
      await reload()
    } catch (err) {
      toast.error('Échec de la réassignation.', { description: (err as Error).message })
    } finally {
      setBulkAssignLoading(false)
    }
  }

  const activeFiltersCount = Object.values(filters).filter(Boolean).length

  // Pagination
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedItems = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const startIdx = visible.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1
  const endIdx = Math.min(currentPage * PAGE_SIZE, visible.length)
  const allOnPageSelected = paginatedItems.length > 0 && paginatedItems.every((item) => selectedIds.has(item.id))
  const selectedCount = selectedIds.size

  return (
    <Card className="border-border">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Filter className="size-5" style={{ color: AMENDIS }} />
            Filtres
            {activeFiltersCount > 0 && (
              <span
                className="rounded-full px-2 py-0.5 text-xs font-bold text-white"
                style={{ backgroundColor: AMENDIS }}
              >
                {activeFiltersCount}
              </span>
            )}
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportExcel}
              disabled={!!exporting}
              className="gap-2 font-semibold transition-all hover:bg-accent"
            >
              {exporting === 'excel' ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              ) : (
                <Download className="size-4" style={{ color: AMENDIS }} />
              )}
              Export Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportPdf}
              disabled={!!exporting}
              className="gap-2 font-semibold transition-all hover:bg-accent"
            >
              {exporting === 'pdf' ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              ) : (
                <FileDown className="size-4" style={{ color: AMENDIS }} />
              )}
              Export PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExportDialogOpen(true)}
              className="gap-2 font-semibold transition-all hover:bg-accent"
            >
              <Settings2 className="size-4" style={{ color: AMENDIS }} />
              Personnaliser
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') apply() }}
              placeholder="Référence, description, opérateur..."
              className="pl-10"
            />
          </div>

          <SelectField value={filters.operator_id} onChange={(v) => set('operator_id', v)} placeholder="Tous les opérateurs">
            {reference.users.map((u) => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
          </SelectField>
          <SelectField value={filters.substation_id} onChange={(v) => set('substation_id', v)} placeholder="Tous les postes">
            {reference.substations.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectField>
          <SelectField value={filters.type} onChange={(v) => set('type', v)} placeholder="Tous les types">
            {reference.types.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectField>
          <SelectField value={filters.priority} onChange={(v) => set('priority', v)} placeholder="Toutes les priorités">
            {reference.priorities.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectField>
          <SelectField value={filters.status} onChange={(v) => set('status', v)} placeholder="Tous les statuts">
            {reference.statuses.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectField>
          <div className="flex items-center gap-2">
            <Input type="date" value={filters.date_from} onChange={(e) => set('date_from', e.target.value)} title="Date début" />
            <span className="text-xs text-muted-foreground">→</span>
            <Input type="date" value={filters.date_to} onChange={(e) => set('date_to', e.target.value)} title="Date fin" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={apply} disabled={loading} size="sm" className="gap-2 font-semibold" style={{ backgroundColor: AMENDIS, color: '#fff' }}>
            {loading ? <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Search className="size-4" />}
            Rechercher
          </Button>
          <Button onClick={clear} variant="outline" size="sm" className="gap-2 font-semibold">
            <X className="size-4" />
            Effacer
          </Button>
        </div>
      </CardContent>

      {/* Bulk action bar */}
      {selectedCount > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 animate-fade-in"
          style={{ backgroundColor: `${AMENDIS}08` }}
        >
          <div className="flex items-center gap-2">
            <div
              className="flex size-8 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: AMENDIS }}
            >
              <CheckSquare className="size-4" />
            </div>
            <span className="text-sm font-semibold text-foreground">
              {selectedCount} intervention{selectedCount > 1 ? 's' : ''} sélectionnée{selectedCount > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Batch status change */}
            <Select
              value=""
              onValueChange={(v) => {
                if (v) handleBulkStatusChange(v as any)
              }}
            >
              <SelectTrigger className="h-8 w-[170px] gap-2 text-xs font-semibold">
                <RefreshCw className="size-3.5" style={{ color: AMENDIS }} />
                <SelectValue placeholder="Changer statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OPEN">Marquer ouverte</SelectItem>
                <SelectItem value="IN_PROGRESS">Marquer en cours</SelectItem>
                <SelectItem value="COMPLETED">Marquer terminée</SelectItem>
              </SelectContent>
            </Select>
            {/* Operator reassignment removed — operator is automatically assigned and immutable */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkExport('excel')}
              disabled={!!exporting}
              className="gap-2 font-semibold"
            >
              {exporting === 'excel' ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              ) : (
                <Download className="size-4" style={{ color: AMENDIS }} />
              )}
              Export sélection
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkExport('pdf')}
              disabled={!!exporting}
              className="gap-2 font-semibold"
            >
              {exporting === 'pdf' ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              ) : (
                <FileDown className="size-4" style={{ color: AMENDIS }} />
              )}
              PDF sélection
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkDeleteOpen(true)}
              className="gap-2 font-semibold text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="size-4" />
              Supprimer ({selectedCount})
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="gap-2 font-semibold"
            >
              <X className="size-4" />
              Annuler
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="border-t border-border">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Inbox className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Aucune intervention trouvée</p>
            <p className="text-xs text-muted-foreground">Modifiez vos filtres ou créez une nouvelle intervention.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="w-10 px-4 py-3">
                    <Checkbox
                      checked={allOnPageSelected}
                      onCheckedChange={toggleSelectPage}
                      aria-label="Sélectionner tout"
                    />
                  </th>
                  <th className="px-4 py-3 font-semibold">Référence</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold hidden md:table-cell">Heure</th>
                  <th className="px-4 py-3 font-semibold">Opérateur</th>
                  <th className="px-4 py-3 font-semibold hidden lg:table-cell">Poste</th>
                  <th className="px-4 py-3 font-semibold hidden lg:table-cell">Équipement</th>
                  <th className="px-4 py-3 font-semibold hidden xl:table-cell">Type</th>
                  <th className="px-4 py-3 font-semibold">Priorité</th>
                  <th className="px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3 font-semibold hidden md:table-cell">Durée</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((item) => {
                  const isSelected = selectedIds.has(item.id)
                  return (
                  <tr
                    key={item.id}
                    className={cn(
                      'cursor-pointer border-b border-border transition-colors hover:bg-muted/30',
                      isSelected && 'bg-accent/40',
                    )}
                    onClick={() => openDetail(item)}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(item.id)}
                        aria-label={`Sélectionner ${item.intervention_reference}`}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{item.intervention_reference}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.date}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground hidden md:table-cell">{item.start_time}{item.end_time ? ` → ${item.end_time}` : ''}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{item.operator.full_name}</td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">{item.substation.name}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate hidden lg:table-cell" title={item.custom_equipment || item.equipment.name}>
                      {item.custom_equipment || item.equipment.name}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden xl:table-cell">{item.custom_intervention_type || item.type}</td>
                    <td className="px-4 py-3"><PriorityBadge priority={item.priority} /></td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <InlineStatusUpdate
                        item={item}
                        onUpdated={(updated) => {
                          setVisible((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground hidden md:table-cell">{item.duration}</td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetail(item)}
                          className="size-8 transition-colors hover:bg-accent"
                          aria-label="Voir les détails"
                          title="Voir les détails"
                        >
                          <Eye className="size-4 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(item)}
                          className="size-8 transition-colors hover:bg-accent"
                          aria-label="Modifier"
                          title="Modifier"
                        >
                          <Pencil className="size-4" style={{ color: AMENDIS }} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDelete(item)}
                          className="size-8 transition-colors hover:bg-red-50"
                          aria-label="Supprimer"
                          title="Supprimer"
                        >
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          <span>
            {visible.length > 0
              ? `Affichage de ${startIdx} à ${endIdx} sur ${visible.length} intervention${visible.length > 1 ? 's' : ''}`
              : 'Aucune intervention'}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="h-7 gap-1 px-2"
            >
              <ChevronLeft className="size-4" />
              Précédent
            </Button>
            <span className="px-2 font-medium text-foreground">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="h-7 gap-1 px-2"
            >
              Suivant
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Detail dialog */}
      <InterventionDetailDialog
        intervention={detailItem}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={(item) => {
          setDetailOpen(false)
          onEdit(item)
        }}
        onDelete={openDelete}
        onDuplicated={() => { reload() }}
      />

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-red-100">
                <Trash2 className="size-4 text-red-600" />
              </div>
              Supprimer l'intervention ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer l'intervention{' '}
              <span className="font-mono font-semibold text-foreground">
                {deleteItem?.intervention_reference}
              </span>{' '}
              ? Cette action est irréversible et l'intervention sera définitivement retirée de l'historique.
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
                  Supprimer définitivement
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk delete confirmation */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-full bg-red-100">
                <Trash2 className="size-4 text-red-600" />
              </div>
              Supprimer {selectedCount} intervention{selectedCount > 1 ? 's' : ''} ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer{' '}
              <span className="font-semibold text-foreground">
                {selectedCount} intervention{selectedCount > 1 ? 's' : ''}
              </span>{' '}
              sélectionnée{selectedCount > 1 ? 's' : ''} ? Cette action est irréversible et toutes les interventions seront définitivement retirées de l'historique.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="gap-2 bg-red-600 text-white hover:bg-red-700"
            >
              {bulkDeleting ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Suppression...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" />
                  Supprimer {selectedCount} intervention{selectedCount > 1 ? 's' : ''}
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Export customization dialog */}
      <ExportDialog open={exportDialogOpen} onOpenChange={setExportDialogOpen} selectedIds={[...selectedIds]} />
    </Card>
  )
}

function SelectField({ value, onChange, placeholder, children }: { value: string; onChange: (v: string) => void; placeholder: string; children: React.ReactNode }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn(!value && 'text-muted-foreground')}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  )
}
