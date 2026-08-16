'use client'

import { useState, useEffect } from 'react'
import { Download, FileDown, X, Check, Settings2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

interface ColumnDef {
  key: string
  label: string
  default: boolean
}

const ALL_COLUMNS: ColumnDef[] = [
  { key: 'reference', label: 'Référence', default: true },
  { key: 'date', label: 'Date', default: true },
  { key: 'start_time', label: 'Heure de début', default: true },
  { key: 'end_time', label: 'Heure de fin', default: true },
  { key: 'operator', label: 'Opérateur', default: true },
  { key: 'substation', label: 'Poste', default: true },
  { key: 'equipment', label: 'Équipement', default: true },
  { key: 'type', label: "Type d'intervention", default: true },
  { key: 'priority', label: 'Priorité', default: true },
  { key: 'status', label: 'Statut', default: true },
  { key: 'duration', label: 'Durée', default: true },
  { key: 'description', label: 'Description', default: false },
  { key: 'actions_taken', label: 'Actions réalisées', default: false },
  { key: 'comments', label: 'Commentaires', default: false },
  { key: 'created_at', label: 'Date de création', default: false },
  { key: 'updated_at', label: 'Date de modification', default: false },
]

export function ExportDialog({
  open,
  onOpenChange,
  selectedIds,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  selectedIds?: string[]
}) {
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(
    new Set(ALL_COLUMNS.filter((c) => c.default).map((c) => c.key)),
  )
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null)

  const toggleColumn = (key: string) => {
    setSelectedColumns((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const selectAll = () => setSelectedColumns(new Set(ALL_COLUMNS.map((c) => c.key)))
  const selectNone = () => setSelectedColumns(new Set())
  const selectDefault = () => setSelectedColumns(new Set(ALL_COLUMNS.filter((c) => c.default).map((c) => c.key)))

  const handleExport = async (format: 'excel' | 'pdf') => {
    if (exporting) return
    if (selectedColumns.size === 0) {
      toast.error('Veuillez sélectionner au moins une colonne à exporter.')
      return
    }
    setExporting(format)
    try {
      const columns = [...selectedColumns]
      const params = {
        columns: format === 'excel' ? columns : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        ids: selectedIds && selectedIds.length > 0 ? selectedIds : undefined,
      }
      if (format === 'excel') await api.exportExcel(params)
      else await api.exportPdf(params)
      toast.success(`Export ${format.toUpperCase()} généré avec succès.`, {
        description: `${selectedColumns.size} colonne(s), ${selectedIds?.length || 'toutes les'} intervention(s)`,
      })
      onOpenChange(false)
    } catch (err) {
      toast.error(`Échec de l'export ${format.toUpperCase()}.`, { description: (err as Error).message })
    } finally {
      setExporting(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Settings2 className="size-5" style={{ color: AMENDIS }} />
            Personnaliser l'export
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-5">
          {/* Date range */}
          <div className="grid gap-2">
            <Label className="text-sm font-semibold">Plage de dates (optionnel)</Label>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                placeholder="Date début"
                className="flex-1"
              />
              <span className="text-xs text-muted-foreground">→</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                placeholder="Date fin"
                className="flex-1"
              />
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => { setDateFrom(''); setDateTo('') }}
                className="text-xs font-semibold hover:underline"
                style={{ color: AMENDIS }}
              >
                Effacer les dates
              </button>
            )}
          </div>

          {/* Column selection */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Colonnes à exporter</Label>
              <span className="text-xs text-muted-foreground">
                {selectedColumns.size}/{ALL_COLUMNS.length} sélectionnée(s)
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAll} className="h-7 gap-1 text-xs">
                <Check className="size-3" /> Tout
              </Button>
              <Button variant="outline" size="sm" onClick={selectDefault} className="h-7 gap-1 text-xs">
                Par défaut
              </Button>
              <Button variant="outline" size="sm" onClick={selectNone} className="h-7 gap-1 text-xs">
                <X className="size-3" /> Aucun
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/30 p-3">
              {ALL_COLUMNS.map((col) => {
                const isSelected = selectedColumns.has(col.key)
                return (
                  <label
                    key={col.key}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent',
                      isSelected && 'font-medium',
                    )}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleColumn(col.key)}
                      aria-label={col.label}
                    />
                    <span className={cn(!isSelected && 'text-muted-foreground')}>{col.label}</span>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Export buttons */}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => handleExport('excel')}
              disabled={!!exporting || selectedColumns.size === 0}
              className="gap-2 font-semibold"
            >
              {exporting === 'excel' ? (
                <span className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground" />
              ) : (
                <Download className="size-4" style={{ color: AMENDIS }} />
              )}
              Export Excel
            </Button>
            <Button
              onClick={() => handleExport('pdf')}
              disabled={!!exporting || selectedColumns.size === 0}
              className="gap-2 font-semibold text-white"
              style={{ backgroundColor: AMENDIS }}
            >
              {exporting === 'pdf' ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <FileDown className="size-4" />
              )}
              Export PDF
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
