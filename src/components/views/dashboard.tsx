'use client'

import { Activity, AlertTriangle, Wrench, Clock, Zap, ShieldCheck, Gauge, CircuitBoard, CalendarDays, Plus, History, FileBarChart, Download, ArrowRight, TrendingUp, TrendingDown, FileText, Users, PieChart as PieChartIcon, RotateCcw, BookOpen } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge, PriorityBadge } from '@/components/amendis/badges'
import { api, type DashboardStats, type Intervention, type PostLog } from '@/lib/api-client'
import type { View } from '@/components/app/app-shell'
import { displayStatus } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend,
  Pie, PieChart, Cell,
  Area, AreaChart,
} from 'recharts'
import { useState, useEffect } from 'react'

const AMENDIS = '#c8202f'
const CHARCOAL = '#1f2429'
const GRAY = '#6b7280'
const AMBER = '#d97706'
const GREEN = '#15803d'
const LIGHT_RED = '#ff8a93'
const PIE_COLORS = [AMENDIS, CHARCOAL, GRAY, AMBER, GREEN, '#9aa3ad', LIGHT_RED, '#7c3aed', '#0ea5e9', '#f97316', '#84cc16', '#ec4899']

export type DashboardPeriod = 'today' | 'week' | 'month' | 'year' | 'all'

const PERIOD_LABELS: Record<DashboardPeriod, string> = {
  today: "Aujourd'hui",
  week: 'Cette semaine',
  month: 'Ce mois',
  year: 'Cette année',
  all: 'Tout',
}

export function Dashboard({
  stats,
  interventions,
  onView,
  period,
  onPeriodChange,
}: {
  stats: DashboardStats
  interventions: Intervention[]
  onView: (v: View) => void
  period: DashboardPeriod
  onPeriodChange: (p: DashboardPeriod) => void
}) {
  const [journalNotes, setJournalNotes] = useState<PostLog[]>([])

  // Load recent journal notes
  useEffect(() => {
    api.postLogs('?page=1&page_size=5').then(data => setJournalNotes(data.items)).catch(() => {})
  }, [])

  const kpis = [
    { label: "Interventions aujourd'hui", value: stats.today_count, icon: CalendarDays, color: AMENDIS, sub: 'Total cumulé : ' + stats.total_interventions, trend: stats.trend ?? null },
    { label: 'Incidents ouverts', value: stats.open_incidents, icon: AlertTriangle, color: '#dc2626', sub: 'À traiter', trend: stats.incidents_trend ?? null },
    { label: 'Maintenance prédictive', value: stats.predictive_maintenance, icon: Activity, color: CHARCOAL, sub: 'Préventive', trend: stats.predictive_trend ?? null },
    { label: 'Maintenance corrective', value: stats.corrective_maintenance, icon: Wrench, color: AMBER, sub: 'Curative', trend: stats.corrective_trend ?? null },
    { label: 'Temps moyen', value: stats.average_duration, icon: Clock, color: GREEN, sub: 'Sur interventions terminées', trend: null },
    { label: 'Temps maximal', value: stats.max_duration, icon: Gauge, color: CHARCOAL, sub: 'Pic enregistré', trend: null },
    { label: 'Coupures programmées', value: stats.outages_count, icon: Zap, color: AMENDIS, sub: 'Coupures', trend: null },
    { label: 'Consignations', value: stats.consignations_count, icon: ShieldCheck, color: CHARCOAL, sub: 'Sécurité', trend: null },
    { label: 'Essais', value: stats.tests_count, icon: CircuitBoard, color: GREEN, sub: 'Tests', trend: null },
    { label: 'Disponibilité réseau', value: stats.network_availability, icon: Activity, color: GRAY, sub: 'Indicateur', trend: null },
  ]

  const tooltipStyle = {
    contentStyle: {
      borderRadius: 8,
      border: '1px solid #e4e7eb',
      fontSize: 12,
      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
      padding: '8px 12px',
    },
    itemStyle: { padding: '2px 0' },
  }

  return (
    <div className="grid gap-5">
      {/* Period filter bar */}
      <Card className="min-w-0 border-border bg-card">
        <CardContent className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex size-9 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${AMENDIS}15`, color: AMENDIS }}
            >
              <CalendarDays className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-foreground">Période d'analyse</p>
              <p className="truncate text-xs text-muted-foreground">
                {stats.date_from && stats.date_to
                  ? `${stats.date_from} → ${stats.date_to}`
                  : PERIOD_LABELS[period]}
              </p>
            </div>
            {stats.trend !== null && stats.trend !== undefined && (
              <div
                className={cn(
                  'flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold',
                  stats.trend > 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : stats.trend < 0
                      ? 'bg-red-50 text-red-700'
                      : 'bg-muted text-muted-foreground',
                )}
                title={`Période précédente : ${stats.previous_count ?? 0} interventions`}
              >
                {stats.trend > 0 ? <TrendingUp className="size-3.5" /> : stats.trend < 0 ? <TrendingDown className="size-3.5" /> : null}
                {stats.trend > 0 ? '+' : ''}{stats.trend}%
                <span className="ml-1 font-normal text-muted-foreground">vs période précédente</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {(Object.keys(PERIOD_LABELS) as DashboardPeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => onPeriodChange(p)}
                className={cn(
                  'flex-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:flex-none',
                  period === p
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                style={period === p ? { color: AMENDIS } : undefined}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* KPI grid */}
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon
          return (
            <Card
              key={kpi.label}
              className="group relative overflow-hidden border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/5"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div
                    className="flex size-9 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110"
                    style={{ backgroundColor: `${kpi.color}12`, color: kpi.color }}
                  >
                    <Icon className="size-4.5" />
                  </div>
                  {kpi.trend !== null && (
                    <div
                      className={cn(
                        'flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold',
                        kpi.trend > 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : kpi.trend < 0
                            ? 'bg-red-50 text-red-700'
                            : 'bg-muted text-muted-foreground',
                      )}
                      title="vs période précédente"
                    >
                      {kpi.trend > 0 ? <TrendingUp className="size-2.5" /> : kpi.trend < 0 ? <TrendingDown className="size-2.5" /> : null}
                      {kpi.trend > 0 ? '+' : ''}{kpi.trend}%
                    </div>
                  )}
                </div>
                <p className="mt-3 text-xs font-medium text-muted-foreground">{kpi.label}</p>
                <p className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">{kpi.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground/70">{kpi.sub}</p>
                <div
                  className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                  style={{ backgroundColor: kpi.color }}
                />
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Quick actions bar */}
      <Card className="min-w-0 border-border bg-gradient-to-r from-card to-muted/20">
        <CardContent className="flex min-w-0 flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2">
            <div
              className="flex size-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${AMENDIS}12`, color: AMENDIS }}
            >
              <Zap className="size-4.5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-foreground">Actions rapides</p>
              <p className="text-xs text-muted-foreground">Accès direct aux fonctions principales</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => onView('new')}
              size="sm"
              className="gap-2 font-semibold shadow-sm transition-all hover:shadow-md active:scale-[0.98]"
              style={{ backgroundColor: AMENDIS, color: '#fff' }}
            >
              <Plus className="size-4" />
              Nouvelle intervention
            </Button>
            <Button
              onClick={() => onView('history')}
              variant="outline"
              size="sm"
              className="gap-2 font-semibold transition-all hover:bg-accent"
            >
              <History className="size-4" />
              Historique
            </Button>
            <Button
              onClick={() => onView('reports')}
              variant="outline"
              size="sm"
              className="gap-2 font-semibold transition-all hover:bg-accent"
            >
              <FileBarChart className="size-4" />
              Rapports
            </Button>
            <Button
              onClick={() => onView('journal-new')}
              variant="outline"
              size="sm"
              className="gap-2 font-semibold transition-all hover:bg-accent"
            >
              <BookOpen className="size-4" />
              Journal de poste
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Charts row 1: Interventions par jour + par poste */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <ChartCard title="Interventions par jour">
          <AreaChart data={stats.by_day.slice(-14)}>
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={AMENDIS} stopOpacity={0.15} />
                <stop offset="95%" stopColor={AMENDIS} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e7eb" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: GRAY }} stroke="#e4e7eb" />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: GRAY }} stroke="#e4e7eb" />
            <Tooltip {...tooltipStyle} />
            <Area type="monotone" dataKey="value" stroke={AMENDIS} strokeWidth={2} fill="url(#areaGradient)" dot={{ fill: AMENDIS, r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: AMENDIS }} />
          </AreaChart>
        </ChartCard>

        <ChartCard title="Interventions par poste">
          <BarChart data={stats.by_substation} layout="vertical" margin={{ left: 20, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e7eb" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: GRAY }} stroke="#e4e7eb" />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: CHARCOAL }} stroke="#e4e7eb" width={110} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="value" fill={CHARCOAL} radius={[0, 6, 6, 0]} maxBarSize={28} />
          </BarChart>
        </ChartCard>
      </div>

      {/* Charts row 2: Types d'intervention + par opérateur */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <ChartCard title="Répartition des interventions">
          {stats.by_type.length === 0 ? (
            <EmptyChart />
          ) : (
            <PieChart>
              <Pie
                data={stats.by_type}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={95}
                paddingAngle={2}
              >
                {stats.by_type.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip {...tooltipStyle} />
              <Legend
                layout="vertical"
                align="right"
                verticalAlign="middle"
                iconType="circle"
                iconSize={8}
                formatter={(value: string) => <span className="text-xs text-muted-foreground">{value}</span>}
              />
            </PieChart>
          )}
        </ChartCard>

        <ChartCard title="Interventions par opérateur">
          {stats.by_operator.length === 0 ? (
            <EmptyChart />
          ) : (
            <BarChart data={stats.by_operator} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e7eb" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: GRAY }} stroke="#e4e7eb" />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: CHARCOAL }} stroke="#e4e7eb" width={120} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="value" fill={AMENDIS} radius={[0, 6, 6, 0]} maxBarSize={24} />
            </BarChart>
          )}
        </ChartCard>
      </div>

      {/* Charts row 3: Statut des interventions */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <ChartCard title="Statut des interventions">
          {stats.by_status.length === 0 ? (
            <EmptyChart />
          ) : (
            <PieChart>
              <Pie
                data={stats.by_status}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {stats.by_status.map((entry, i) => {
                  const color = entry.name === 'En cours' ? AMBER : entry.name === 'Ouverte' ? '#0ea5e9' : GREEN
                  return <Cell key={i} fill={color} />
                })}
              </Pie>
              <Tooltip {...tooltipStyle} />
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                iconType="circle"
                iconSize={8}
                formatter={(value: string) => <span className="text-xs text-muted-foreground">{value}</span>}
              />
            </PieChart>
          )}
        </ChartCard>

        <ChartCard title="Répartition par priorité">
          <BarChart data={stats.by_priority}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e7eb" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: GRAY }} stroke="#e4e7eb" />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: GRAY }} stroke="#e4e7eb" />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
              {stats.by_priority.map((entry, i) => {
                const color =
                  entry.name === 'Critique' ? '#dc2626' :
                  entry.name === 'Élevé' ? '#f97316' :
                  entry.name === 'Moyen' ? AMBER :
                  GREEN
                return <Cell key={i} fill={color} />
              })}
            </Bar>
          </BarChart>
        </ChartCard>
      </div>

      {/* Recent interventions */}
      <Card className="min-w-0 border-border">
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
          <CardTitle className="text-lg font-bold tracking-tight">Interventions récentes</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onView('history')}
            className="gap-2 font-semibold text-foreground transition-all hover:bg-accent"
          >
            Voir toutes les interventions
          </Button>
        </CardHeader>
        <CardContent className="min-w-0 overflow-hidden p-0">
          {interventions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <Activity className="size-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Aucune intervention enregistrée</p>
              <p className="text-xs text-muted-foreground">Créez votre première intervention pour la voir apparaître ici.</p>
              <Button
                onClick={() => onView('new')}
                className="mt-2 gap-2 text-sm font-semibold"
                style={{ backgroundColor: AMENDIS, color: '#fff' }}
              >
                Nouvelle intervention
              </Button>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[700px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Référence</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Opérateur</th>
                    <th className="px-4 py-3 font-semibold">Poste</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Priorité</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3 font-semibold">Durée</th>
                  </tr>
                </thead>
                <tbody>
                  {interventions.slice(0, 8).map((item) => (
                    <tr key={item.id} className="border-b border-border transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{item.intervention_reference}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.date}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{item.operator.full_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.substation.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.custom_intervention_type || item.type}</td>
                      <td className="px-4 py-3"><PriorityBadge priority={item.priority} /></td>
                      <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{item.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dernières notes du journal */}
      {journalNotes.length > 0 && (
        <Card className="min-w-0 border-border">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight">
              <BookOpen className="size-5" style={{ color: AMENDIS }} />
              Dernières notes du journal
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView('journal-history')}
              className="gap-2 font-semibold text-foreground transition-all hover:bg-accent"
            >
              Voir le journal
            </Button>
          </CardHeader>
          <CardContent className="min-w-0 p-0">
            <div className="divide-y divide-border">
              {journalNotes.map((note) => (
                <div key={note.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/20">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <BookOpen className="size-3.5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{note.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>{note.date} à {note.time}</span>
                      <span>{note.operator.full_name}</span>
                      <span>{note.substation.name}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="min-w-0 border-border">
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="text-base font-bold tracking-tight text-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="min-w-0 p-4">
        <ResponsiveContainer width="100%" height={280}>
          {children as any}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

function EmptyChart() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      Aucune donnée disponible
    </div>
  )
}
