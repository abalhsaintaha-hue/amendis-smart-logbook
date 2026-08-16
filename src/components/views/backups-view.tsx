'use client'

import { useState, useEffect, useCallback } from 'react'
import { Archive, Plus, Download, Info, CheckCircle2, AlertCircle, HardDrive } from 'lucide-react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api-client'

interface Backup {
  backup_date: string
  backup_name: string
  size: number
}

function Spinner() {
  return (
    <span
      className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground"
      aria-hidden
    />
  )
}

function formatSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Ko'
  const mb = 1024 * 1024
  if (bytes < mb) {
    return `${(bytes / 1024).toFixed(2)} Ko`
  }
  return `${(bytes / mb).toFixed(2)} Mo`
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function BackupsView({ onError }: { onError: (msg: string) => void }) {
  const [backups, setBackups] = useState<Backup[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [lastMessage, setLastMessage] = useState<string | null>(null)

  const fetchBackups = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.backups()
      setBackups(Array.isArray(data) ? (data as Backup[]) : [])
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Erreur lors du chargement des sauvegardes.')
      setBackups([])
    } finally {
      setLoading(false)
    }
  }, [onError])

  useEffect(() => {
    fetchBackups()
  }, [fetchBackups])

  const handleCreate = async () => {
    setCreating(true)
    setLastMessage(null)
    try {
      const res = await api.createBackup()
      const msg = (res && typeof res === 'object' && 'message' in res && typeof (res as { message: unknown }).message === 'string')
        ? (res as { message: string }).message
        : 'Sauvegarde créée avec succès.'
      setLastMessage(msg)
      await fetchBackups()
      toast.success('Sauvegarde créée avec succès.', { description: res.backup_name })
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur lors de la création de la sauvegarde.'
      onError(msg)
      toast.error('Échec de la création de la sauvegarde.', { description: msg })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Alert className="border-border bg-muted/40">
        <Info className="size-4 text-muted-foreground" />
        <AlertDescription>
          Les sauvegardes sont stockées sur le serveur dans le dossier <code className="rounded bg-muted px-1 py-0.5 text-xs font-mono">/backups</code>.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: '#1f2429' }}
            >
              <Archive className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Sauvegardes de la base de données</CardTitle>
          </div>
          <Button
            onClick={handleCreate}
            disabled={creating}
            className="shadow-xs"
            style={{ backgroundColor: '#c8202f', color: '#fff' }}
          >
            {creating ? <Spinner /> : <Plus className="size-4" />}
            <span>{creating ? 'Création...' : 'Créer une sauvegarde'}</span>
          </Button>
        </CardHeader>
        <CardContent>
          {lastMessage && (
            <div className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>{lastMessage}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Spinner />
              <span>Chargement des sauvegardes...</span>
            </div>
          ) : backups.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <HardDrive className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Aucune sauvegarde disponible</p>
              <p className="text-xs text-muted-foreground/70">Cliquez sur « Créer une sauvegarde » pour en générer une.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom du fichier</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Taille</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {backups.map((b, i) => (
                  <TableRow key={`${b.backup_name}-${i}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Archive className="size-4 text-muted-foreground" />
                        <span className="font-mono text-xs">{b.backup_name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(b.backup_date)}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
                        {formatSize(b.size)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" disabled aria-label="Télécharger (indisponible)">
                        <Download className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loading && backups.length > 0 && (
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <AlertCircle className="size-3.5" />
              <span>Le téléchargement direct n&apos;est pas disponible en mode démo.</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
