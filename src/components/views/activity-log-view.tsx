'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Activity, Plus, Pencil, Trash2, LogIn, LogOut, Download, Archive, FileDown,
  UserPlus, KeyRound, RefreshCw, History, X, ChevronLeft, ChevronRight,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RoleBadge } from '@/components/amendis/badges'
import { api, type ActivityLog } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

const ACTION_CONFIG: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  CREATE: { icon: Plus, color: '#15803d', bg: '#dcfce7', label: 'Création' },
  UPDATE: { icon: Pencil, color: '#1f2429', bg: '#e9ecef', label: 'Modification' },
  DELETE: { icon: Trash2, color: '#dc2626', bg: '#fee2e2', label: 'Suppression' },
  LOGIN: { icon: LogIn, color: '#1f2429', bg: '#e9ecef', label: 'Connexion' },
  LOGOUT: { icon: LogOut, color: '#6b7280', bg: '#f1f3f5', label: 'Déconnexion' },
  STATUS_CHANGE: { icon: RefreshCw, color: '#d97706', bg: '#fef3c7', label: 'Statut' },
  EXPORT: { icon: Download, color: '#c8202f', bg: '#fdecee', label: 'Export' },
  BACKUP: { icon: Archive, color: '#1f2429', bg: '#e9ecef', label: 'Sauvegarde' },
  REGISTER: { icon: UserPlus, color: '#15803d', bg: '#dcfce7', label: 'Inscription' },
  PASSWORD_CHANGE: { icon: KeyRound, color: '#d97706', bg: '#fef3c7', label: 'Mot de passe' },
}

function formatRelativeTime(iso: string): string {
  const now = new Date()
  const date = new Date(iso)
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return 'À l\'instant'
  if (diffMin < 60) return `Il y a ${diffMin} min`
  if (diffHour < 24) return `Il y a ${diffHour} h`
  if (diffDay < 7) return `Il y a ${diffDay} j`
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function ActivityLogView() {
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const PAGE_SIZE = 20

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (actionFilter !== 'all') params.append('action', actionFilter)
      if (dateFrom) params.append('date_from', dateFrom)
      if (dateTo) params.append('date_to', dateTo)
      params.append('page', String(page))
      params.append('page_size', String(PAGE_SIZE))
      const query = `?${params.toString()}`
      const data = await api.activities(query)
      setActivities(data.items)
      setTotalPages(data.total_pages)
      setTotal(data.total)
    } catch {
      setActivities([])
    } finally {
      setLoading(false)
    }
  }, [actionFilter, dateFrom, dateTo, page])

  useEffect(() => {
    fetch()
  }, [fetch])

  useEffect(() => {
    setPage(1)
  }, [actionFilter, dateFrom, dateTo])

  const actionOptions = [
    { value: 'all', label: 'Toutes les actions' },
    { value: 'CREATE', label: 'Créations' },
    { value: 'UPDATE', label: 'Modifications' },
    { value: 'DELETE', label: 'Suppressions' },
    { value: 'STATUS_CHANGE', label: 'Changements de statut' },
    { value: 'LOGIN', label: 'Connexions' },
    { value: 'EXPORT', label: 'Exports' },
    { value: 'BACKUP', label: 'Sauvegardes' },
    { value: 'REGISTER', label: 'Inscriptions' },
    { value: 'PASSWORD_CHANGE', label: 'Mots de passe' },
  ]

  return (
    <Card className="min-w-0 border-border">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <History className="size-5" style={{ color: AMENDIS }} />
            Journal d'activité
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="h-9 w-[200px]">
                <SelectValue placeholder="Filtrer par action" />
              </SelectTrigger>
              <SelectContent>
                {actionOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Date début"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span className="text-xs text-muted-foreground">→</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Date fin"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {(dateFrom || dateTo) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setDateFrom(''); setDateTo('') }}
                className="h-9 gap-1 px-2 text-xs"
              >
                <X className="size-3" />
                Effacer dates
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={fetch}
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
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-muted-foreground">
            <span className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground" />
            Chargement du journal d'activité...
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Activity className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Aucune activité enregistrée</p>
            <p className="text-xs text-muted-foreground">Les actions des utilisateurs apparaîtront ici.</p>
          </div>
        ) : (
          <div className="max-h-[700px] overflow-y-auto">
            <div className="relative p-6">
              {/* Timeline line */}
              <div
                className="absolute left-[37px] top-6 bottom-6 w-px bg-border"
                aria-hidden
              />
              <div className="flex flex-col gap-4">
                {activities.map((item, i) => {
                  const config = ACTION_CONFIG[item.action] || { icon: Activity, color: '#6b7280', bg: '#f1f3f5', label: item.action }
                  const Icon = config.icon
                  return (
                    <div
                      key={item.id}
                      className="relative flex items-start gap-4 animate-fade-in"
                      style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}
                    >
                      {/* Icon bubble */}
                      <div
                        className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-card shadow-sm"
                        style={{ backgroundColor: config.bg, color: config.color }}
                      >
                        <Icon className="size-4" />
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1 pb-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                            style={{ backgroundColor: config.bg, color: config.color }}
                          >
                            {config.label}
                          </span>
                          {item.user && (
                            <span className="text-sm font-semibold text-foreground">
                              {item.user.full_name}
                            </span>
                          )}
                          {item.user && <RoleBadge role={item.user.role} />}
                          <span className="text-xs text-muted-foreground" title={formatFullDate(item.created_at)}>
                            {formatRelativeTime(item.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-foreground">{item.description}</p>
                        {item.metadata && Object.keys(item.metadata).length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {Object.entries(item.metadata).slice(0, 3).map(([key, value]) => (
                              <span
                                key={key}
                                className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                              >
                                {key}: {String(value).slice(0, 30)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>

      {/* Pagination footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        <span>
          {total > 0
            ? `${total} activité(s) au total — Page ${page} sur ${totalPages}`
            : 'Aucune activité'}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            className="h-7 gap-1 px-2"
          >
            <ChevronLeft className="size-4" />
            Précédent
          </Button>
          <span className="px-2 font-medium text-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
            className="h-7 gap-1 px-2"
          >
            Suivant
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </Card>
  )
}
