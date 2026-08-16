'use client'

import { useState, useEffect } from 'react'
import {
  User as UserIcon, Activity, FileText, Clock, TrendingUp,
  LogIn, Plus, Pencil, Trash2, RefreshCw, Download, Archive,
  ClipboardList, Calendar, Award, Zap,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RoleBadge, StatusBadge, PriorityBadge } from '@/components/amendis/badges'
import { api, type User } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

const ACTION_ICONS: Record<string, any> = {
  CREATE: Plus,
  UPDATE: Pencil,
  DELETE: Trash2,
  LOGIN: LogIn,
  STATUS_CHANGE: RefreshCw,
  EXPORT: Download,
  BACKUP: Archive,
  REGISTER: UserIcon,
  PASSWORD_CHANGE: Clock,
}

function formatRelativeTime(iso: string): string {
  const now = new Date()
  const date = new Date(iso)
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)
  if (diffMin < 60) return `Il y a ${diffMin} min`
  if (diffHour < 24) return `Il y a ${diffHour} h`
  if (diffDay < 7) return `Il y a ${diffDay} j`
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export function ProfileView({ user }: { user: User }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const profile = await api.profile()
        if (!cancelled) setData(profile)
      } catch {
        if (!cancelled) setData(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <Card className="min-w-0">
        <CardContent className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
          <span className="size-5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
          Chargement du profil...
        </CardContent>
      </Card>
    )
  }

  if (!data) {
    return (
      <Card className="min-w-0">
        <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
          <UserIcon className="size-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">Impossible de charger le profil.</p>
        </CardContent>
      </Card>
    )
  }

  const stats = data.stats
  const initials = user.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="grid gap-5">
      {/* Profile header card */}
      <Card className="min-w-0 overflow-hidden border-border">
        <div
          className="h-24 w-full"
          style={{ background: 'linear-gradient(135deg, #1f2429 0%, #2d343c 100%)' }}
        />
        <CardContent className="relative p-6">
          <div className="-mt-16 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
            <div
              className="flex size-24 shrink-0 items-center justify-center rounded-2xl border-4 border-card text-2xl font-extrabold text-white shadow-lg"
              style={{ backgroundColor: AMENDIS }}
            >
              {initials}
            </div>
            <div className="flex-1 pb-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">{user.full_name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <RoleBadge role={user.role} />
                <span className="font-mono text-xs text-muted-foreground">{user.login_id || user.username}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Membre depuis le {new Date(user.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Interventions"
          value={stats.total_interventions}
          icon={ClipboardList}
          color={AMENDIS}
          sub="Total créé"
        />
        <StatCard
          label="Modèles"
          value={stats.total_templates}
          icon={FileText}
          color="#1f2429"
          sub="Modèles personnels"
        />
        <StatCard
          label="Activités"
          value={stats.total_activities}
          icon={Activity}
          color="#15803d"
          sub="Actions tracées"
        />
        <StatCard
          label="Dernière connexion"
          value={stats.last_login ? formatRelativeTime(stats.last_login) : '—'}
          icon={LogIn}
          color="#d97706"
          sub={stats.last_login ? formatDate(stats.last_login) : 'Aucune'}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Status distribution */}
        <Card className="min-w-0">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
              <TrendingUp className="size-4" style={{ color: AMENDIS }} />
              Répartition par statut
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {stats.by_status.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Aucune intervention</p>
            ) : (
              <div className="grid gap-3">
                {stats.by_status.map((s: any) => {
                  const pct = stats.total_interventions > 0 ? Math.round((s.count / stats.total_interventions) * 100) : 0
                  return (
                    <div key={s.status} className="grid gap-1">
                      <div className="flex items-center justify-between">
                        <StatusBadge status={s.status} />
                        <span className="text-sm font-bold text-foreground">{s.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: s.status === 'COMPLETED' ? '#15803d' : s.status === 'IN_PROGRESS' ? '#d97706' : '#3b82f6',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Type distribution */}
        <Card className="min-w-0">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
              <Zap className="size-4" style={{ color: AMENDIS }} />
              Top types d'intervention
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {stats.by_type.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Aucune intervention</p>
            ) : (
              <div className="grid gap-2">
                {stats.by_type.map((t: any, i: number) => {
                  const max = stats.by_type[0]?.count || 1
                  const pct = Math.round((t.count / max) * 100)
                  return (
                    <div key={t.type} className="flex items-center gap-3">
                      <span className="w-5 text-xs font-bold text-muted-foreground">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-foreground">{t.type}</span>
                          <span className="text-xs font-bold text-foreground">{t.count}</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: AMENDIS }}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent interventions */}
      <Card className="min-w-0">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
            <ClipboardList className="size-4" style={{ color: AMENDIS }} />
            Interventions récentes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {data.recent_interventions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Aucune intervention créée</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Référence</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Poste</th>
                    <th className="px-4 py-3 font-semibold hidden md:table-cell">Type</th>
                    <th className="px-4 py-3 font-semibold">Priorité</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_interventions.map((item: any) => (
                    <tr key={item.id} className="border-b border-border transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{item.reference}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.date}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.substation}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{item.type}</td>
                      <td className="px-4 py-3"><PriorityBadge priority={item.priority} /></td>
                      <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent activities */}
      <Card className="min-w-0">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-bold tracking-tight">
            <Activity className="size-4" style={{ color: AMENDIS }} />
            Activité récente
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {data.recent_activities.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucune activité</p>
          ) : (
            <div className="relative">
              <div className="absolute left-[19px] top-2 bottom-2 w-px bg-border" aria-hidden />
              <div className="flex flex-col gap-3">
                {data.recent_activities.map((a: any) => {
                  const Icon = ACTION_ICONS[a.action] || Activity
                  return (
                    <div key={a.id} className="flex items-start gap-3">
                      <div
                        className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-card bg-muted"
                      >
                        <Icon className="size-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1 pb-1">
                        <p className="text-sm text-foreground">{a.description}</p>
                        <p className="text-xs text-muted-foreground" title={formatDate(a.created_at)}>
                          {formatRelativeTime(a.created_at)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({
  label, value, icon: Icon, color, sub,
}: {
  label: string
  value: string | number
  icon: any
  color: string
  sub: string
}) {
  return (
    <Card className="min-w-0">
      <CardContent className="p-4">
        <div
          className="flex size-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${color}15`, color }}
        >
          <Icon className="size-4.5" />
        </div>
        <p className="mt-3 text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/80">{sub}</p>
      </CardContent>
    </Card>
  )
}
