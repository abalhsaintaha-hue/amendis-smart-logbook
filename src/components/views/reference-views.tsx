'use client'

import { useState, useMemo } from 'react'
import { Search, Building2, Boxes, Plus, X } from 'lucide-react'
import {
  Card, CardHeader, CardTitle, CardContent,
} from '@/components/ui/card'
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { api, type ReferenceData, type NamedEntity } from '@/lib/api-client'
import { toast } from 'sonner'

function Spinner() {
  return (
    <span
      className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground"
      aria-hidden
    />
  )
}

function ActiveBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
      <span className="size-1.5 rounded-full bg-emerald-500" />
      Actif
    </Badge>
  ) : (
    <Badge variant="secondary" className="bg-muted text-muted-foreground">
      <span className="size-1.5 rounded-full bg-muted-foreground/50" />
      Inactif
    </Badge>
  )
}

function frenchSortPreservingAutre(items: NamedEntity[]): NamedEntity[] {
  const autre = items.find((i) => i.name.toLowerCase() === 'autre')
  const rest = items.filter((i) => i.name.toLowerCase() !== 'autre')
  const sorted = [...rest].sort((a, b) =>
    a.name.localeCompare(b.name, 'fr', { sensitivity: 'base', numeric: true }),
  )
  return autre ? [...sorted, autre] : sorted
}

export function PostesView({ reference }: { reference: ReferenceData | null }) {
  const [query, setQuery] = useState('')

  const substations = reference?.substations ?? []

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = q
      ? substations.filter((s) => s.name.toLowerCase().includes(q))
      : substations
    return [...base].sort((a, b) =>
      a.name.localeCompare(b.name, 'fr', { sensitivity: 'base', numeric: true }),
    )
  }, [substations, query])

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: '#c8202f' }}
            >
              <Building2 className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Postes électriques</CardTitle>
            <Badge variant="secondary" className="ml-1 bg-muted text-foreground">
              {substations.length} {substations.length > 1 ? 'postes' : 'poste'}
            </Badge>
          </div>
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un poste..."
              aria-label="Rechercher un poste"
              className="h-9 pl-9"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <Building2 className="size-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              {query ? 'Aucun poste ne correspond à votre recherche.' : 'Aucune intervention disponible.'}
            </p>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto rounded-md border border-border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead className="w-16 text-center">#</TableHead>
                  <TableHead>Nom du poste</TableHead>
                  <TableHead className="text-right">Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s, idx) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-center text-xs text-muted-foreground">{idx + 1}</TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-right">
                      <ActiveBadge active={s.is_active} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function EquipmentsView({
  reference,
  onRefresh,
}: {
  reference: ReferenceData | null
  onRefresh?: () => void
}) {
  const [query, setQuery] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const equipments = reference?.equipments ?? []

  const sortedAll = useMemo(() => frenchSortPreservingAutre(equipments), [equipments])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return sortedAll
    return sortedAll.filter((e) => e.name.toLowerCase().includes(q))
  }, [sortedAll, query])

  const handleAddEquipment = async () => {
    const name = newName.trim()
    if (!name) {
      setError('Le nom de l\'équipement est obligatoire.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api.createEquipment({ name })
      toast.success(`Équipement « ${name} » ajouté avec succès.`)
      setNewName('')
      setDialogOpen(false)
      // Refresh the reference data so the new equipment appears in the list
      if (onRefresh) onRefresh()
    } catch (err) {
      const msg = (err as Error).message
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="flex size-8 items-center justify-center rounded-md"
                style={{ backgroundColor: '#1f2429' }}
              >
                <Boxes className="size-4 text-white" />
              </span>
              <CardTitle className="text-lg font-bold tracking-tight">Équipements</CardTitle>
              <Badge variant="secondary" className="ml-1 bg-muted text-foreground">
                {equipments.length} {equipments.length > 1 ? 'équipements' : 'équipement'}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un équipement..."
                  aria-label="Rechercher un équipement"
                  className="h-9 pl-9"
                />
              </div>
              <Button
                size="sm"
                onClick={() => { setNewName(''); setError(''); setDialogOpen(true) }}
                className="gap-2 font-semibold shadow-sm transition-all hover:shadow-md"
                style={{ backgroundColor: '#c8202f', color: '#fff' }}
              >
                <Plus className="size-4" />
                Nouvel équipement
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <Boxes className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {query ? 'Aucun équipement ne correspond à votre recherche.' : 'Aucun équipement disponible.'}
              </p>
            </div>
          ) : (
            <div className="max-h-[600px] overflow-y-auto rounded-md border border-border">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow>
                    <TableHead className="w-16 text-center">#</TableHead>
                    <TableHead>Nom de l&apos;équipement</TableHead>
                    <TableHead className="text-right">Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((e, idx) => (
                    <TableRow key={e.id}>
                      <TableCell className="text-center text-xs text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell className="font-medium">{e.name}</TableCell>
                      <TableCell className="text-right">
                        <ActiveBadge active={e.is_active} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Equipment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter un équipement</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="equipment-name">Nom de l&apos;équipement</Label>
              <Input
                id="equipment-name"
                value={newName}
                onChange={(e) => { setNewName(e.target.value); setError('') }}
                placeholder="Ex. Armoire de commande HTA"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !saving) handleAddEquipment()
                }}
              />
              {error && (
                <p className="text-sm font-medium text-destructive">{error}</p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button
              onClick={handleAddEquipment}
              disabled={saving || !newName.trim()}
              className="gap-2 font-semibold shadow-sm transition-all hover:shadow-md"
              style={{ backgroundColor: '#c8202f', color: '#fff' }}
            >
              {saving ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Ajout...
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                  Ajouter
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default function ReferenceViewsFallback() {
  return (
    <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
      <Spinner />
      <span>Chargement...</span>
    </div>
  )
}
