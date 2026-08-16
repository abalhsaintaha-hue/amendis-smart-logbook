'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { api, type ReferenceData, type PostLog } from '@/lib/api-client'
import { PenLine, Search, CalendarDays, Building2, User, FileText, Trash2, Download, Eye, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export function JournalHistory({
  reference,
  onNewNote,
  onError,
}: {
  reference: ReferenceData
  onNewNote: () => void
  onError: (msg: string) => void
}) {
  const [entries, setEntries] = useState<PostLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [operatorFilter, setOperatorFilter] = useState('')
  const [substationFilter, setSubstationFilter] = useState('')
  const [selectedEntry, setSelectedEntry] = useState<PostLog | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const loadEntries = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('page_size', '20')
      if (search) params.set('search', search)
      if (operatorFilter) params.set('operator_id', operatorFilter)
      if (substationFilter) params.set('substation_id', substationFilter)

      const data = await api.postLogs(`?${params.toString()}`)
      setEntries(data.items)
      setTotal(data.total)
    } catch (err) {
      onError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEntries()
  }, [page, search, operatorFilter, substationFilter])

  const handleDelete = async (id: string) => {
    try {
      await api.deletePostLog(id)
      toast.success('Note supprimée avec succès.')
      setDeleteConfirm(null)
      loadEntries()
    } catch (err) {
      onError((err as Error).message)
    }
  }

  const handleExportPdf = async (ids?: string[]) => {
    try {
      await api.exportPostLogsPdf(ids)
      toast.success('PDF exporté avec succès.')
    } catch (err) {
      onError((err as Error).message)
    }
  }

  const resetFilters = () => {
    setSearch('')
    setOperatorFilter('')
    setSubstationFilter('')
    setPage(1)
  }

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="grid gap-4">
      {/* Header */}
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-bold tracking-tight">Historique du journal de poste</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportPdf()} className="gap-2">
                <Download className="size-4" />
                Exporter PDF
              </Button>
              <Button
                size="sm"
                onClick={onNewNote}
                className="gap-2 font-semibold"
                style={{ backgroundColor: '#c8202f', color: '#fff' }}
              >
                <PenLine className="size-4" />
                Nouvelle note
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {/* Filters */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  placeholder="Rechercher dans le journal..."
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={operatorFilter} onValueChange={(v) => { setOperatorFilter(v === '__all__' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Opérateur" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous les opérateurs</SelectItem>
                {reference.users.filter(u => u.is_active).sort((a, b) => a.full_name.localeCompare(b.full_name)).map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={substationFilter} onValueChange={(v) => { setSubstationFilter(v === '__all__' ? '' : v); setPage(1) }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Poste" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tous les postes</SelectItem>
                {reference.substations.filter(s => s.is_active).sort((a, b) => a.name.localeCompare(b.name)).map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(search || operatorFilter || substationFilter) && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-muted-foreground">
                Réinitialiser
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Entries list */}
      <Card className="border-border">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <span className="size-6 animate-spin rounded-full border-2 border-muted border-t-foreground" />
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <FileText className="size-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Aucune note dans le journal</p>
              <p className="text-xs text-muted-foreground">Créez votre première note pour la voir apparaître ici.</p>
              <Button
                onClick={onNewNote}
                className="mt-2 gap-2 text-sm font-semibold"
                style={{ backgroundColor: '#c8202f', color: '#fff' }}
              >
                <PenLine className="size-4" />
                Nouvelle note
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="group flex items-start gap-4 px-4 py-3 transition-colors hover:bg-muted/30"
                >
                  <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <FileText className="size-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      onClick={() => setSelectedEntry(entry)}
                      className="text-left text-sm font-semibold text-foreground hover:underline"
                    >
                      {entry.title}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="size-3" />
                        {entry.date} à {entry.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="size-3" />
                        {entry.operator.full_name}
                      </span>
                      <span className="flex items-center gap-1">
                        <Building2 className="size-3" />
                        {entry.substation.name}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedEntry(entry)}
                      className="size-8 p-0"
                      title="Voir"
                    >
                      <Eye className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleExportPdf([entry.id])}
                      className="size-8 p-0"
                      title="Exporter PDF"
                    >
                      <Download className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteConfirm(entry.id)}
                      className="size-8 p-0 text-destructive hover:text-destructive"
                      title="Supprimer"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2 text-sm text-muted-foreground">
          <span>{total} note(s) au total</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              Précédent
            </Button>
            <span>Page {page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              Suivant
            </Button>
          </div>
        </div>
      )}

      {/* View entry dialog */}
      <Dialog open={!!selectedEntry} onOpenChange={() => setSelectedEntry(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedEntry?.title}</DialogTitle>
          </DialogHeader>
          {selectedEntry && (
            <div className="grid gap-4">
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-4" />
                  {selectedEntry.date} à {selectedEntry.time}
                </span>
                <span className="flex items-center gap-1.5">
                  <User className="size-4" />
                  {selectedEntry.operator.full_name}
                </span>
                <span className="flex items-center gap-1.5">
                  <Building2 className="size-4" />
                  {selectedEntry.substation.name}
                </span>
              </div>
              <div
                className="tiptap-content prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: selectedEntry.content }}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedEntry(null)}>
              Fermer
            </Button>
            <Button
              onClick={() => { if (selectedEntry) handleExportPdf([selectedEntry.id]) }}
              className="gap-2"
              style={{ backgroundColor: '#c8202f', color: '#fff' }}
            >
              <Download className="size-4" />
              Exporter PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer cette note ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Cette action est irréversible. La note sera définitivement supprimée.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Annuler</Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
