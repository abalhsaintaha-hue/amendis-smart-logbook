'use client'

import { useState, useEffect, useCallback } from 'react'
import { FileBarChart, Calendar, TrendingUp, AlertCircle, Clock, Printer } from 'lucide-react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
} from '@/components/ui/card'
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/amendis/badges'
import { api } from '@/lib/api-client'
import { cn } from '@/lib/utils'

interface DailyRow {
  date: string
  operator: string
  substation: string
  travaux: string
  duration: string
  status: string
}

interface MonthlyReport {
  month: string
  interventions: number
  incidents: number
  average_duration: string
  operators: { name: string; count: number }[]
  substations: { name: string; count: number }[]
  observations: string
}

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

function Spinner() {
  return (
    <span
      className="size-4 animate-spin rounded-full border-2 border-muted border-t-foreground"
      aria-hidden
    />
  )
}

function KpiCard({ label, value, icon: Icon, accent }: { label: string; value: string | number; icon: typeof TrendingUp; accent: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className="flex size-8 items-center justify-center rounded-md" style={{ backgroundColor: accent }}>
          <Icon className="size-4 text-white" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
    </div>
  )
}

export default function ReportsView() {
  const today = new Date().toISOString().slice(0, 10)
  const [day, setDay] = useState<string>(today)
  const [daily, setDaily] = useState<DailyRow[]>([])
  const [dailyLoading, setDailyLoading] = useState(true)
  const [dailyError, setDailyError] = useState<string | null>(null)

  const now = new Date()
  const [year, setYear] = useState<number>(now.getFullYear())
  const [month, setMonth] = useState<number>(now.getMonth() + 1)
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null)
  const [monthlyLoading, setMonthlyLoading] = useState(true)
  const [monthlyError, setMonthlyError] = useState<string | null>(null)

  const fetchDaily = useCallback(async (d: string) => {
    setDailyLoading(true)
    setDailyError(null)
    try {
      const data = await api.dailyReport(d)
      setDaily(Array.isArray(data) ? (data as DailyRow[]) : [])
    } catch (e) {
      setDailyError(e instanceof Error ? e.message : 'Erreur lors du chargement.')
      setDaily([])
    } finally {
      setDailyLoading(false)
    }
  }, [])

  const fetchMonthly = useCallback(async (y: number, m: number) => {
    setMonthlyLoading(true)
    setMonthlyError(null)
    try {
      const data = await api.monthlyReport(y, m)
      setMonthly(data as MonthlyReport)
    } catch (e) {
      setMonthlyError(e instanceof Error ? e.message : 'Erreur lors du chargement.')
      setMonthly(null)
    } finally {
      setMonthlyLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDaily(day)
  }, [day, fetchDaily])

  useEffect(() => {
    fetchMonthly(year, month)
  }, [year, month, fetchMonthly])

  const yearOptions = (() => {
    const current = now.getFullYear()
    const arr: number[] = []
    for (let y = current; y >= current - 4; y--) arr.push(y)
    return arr
  })()

  return (
    <div className="flex flex-col gap-4">
      {/* Print-only header */}
      <div className="print-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Amendis Smart Logbook</h1>
            <p className="text-sm text-muted-foreground">Gestion numérique des interventions</p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>Rapport mensuel — {MONTHS_FR[month - 1]} {year}</p>
            <p>Édité le {new Date().toLocaleDateString('fr-FR')}</p>
          </div>
        </div>
      </div>

      {/* Daily report */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: '#c8202f' }}
            >
              <FileBarChart className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Rapport journalier</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-muted-foreground" />
            <input
              type="date"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              aria-label="Sélectionner la date"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </CardHeader>
        <CardContent>
          {dailyLoading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Spinner />
              <span>Chargement du rapport...</span>
            </div>
          ) : dailyError ? (
            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="size-4" />
              <span>{dailyError}</span>
            </div>
          ) : daily.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <FileBarChart className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Aucune intervention ce jour.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Opérateur</TableHead>
                  <TableHead>Poste</TableHead>
                  <TableHead>Travaux</TableHead>
                  <TableHead>Durée</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daily.map((row, i) => (
                  <TableRow key={`${row.date}-${i}`}>
                    <TableCell className="text-muted-foreground">
                      {new Date(row.date).toLocaleDateString('fr-FR')}
                    </TableCell>
                    <TableCell className="font-medium">{row.operator}</TableCell>
                    <TableCell>{row.substation}</TableCell>
                    <TableCell className="max-w-[320px] truncate" title={row.travaux}>{row.travaux}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{row.duration}</TableCell>
                    <TableCell>
                      <StatusBadge status={row.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Monthly report */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: '#1f2429' }}
            >
              <TrendingUp className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Rapport mensuel</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              aria-label="Sélectionner le mois"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {MONTHS_FR.map((label, idx) => (
                <option key={idx} value={idx + 1}>{label}</option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              aria-label="Sélectionner l'année"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast.info('Préparation de l\'impression...', { description: `${MONTHS_FR[month - 1]} ${year}` })
                setTimeout(() => window.print(), 300)
              }}
              className="gap-2 font-semibold"
            >
              <Printer className="size-4" style={{ color: '#c8202f' }} />
              Imprimer
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {monthlyLoading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Spinner />
              <span>Chargement du rapport...</span>
            </div>
          ) : monthlyError ? (
            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="size-4" />
              <span>{monthlyError}</span>
            </div>
          ) : !monthly ? (
            <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
              <TrendingUp className="size-8 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Aucune donnée disponible.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {/* KPI cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <KpiCard label="Interventions" value={monthly.interventions} icon={TrendingUp} accent="#c8202f" />
                <KpiCard label="Incidents" value={monthly.incidents} icon={AlertCircle} accent="#d97706" />
                <KpiCard label="Durée moyenne" value={monthly.average_duration || '—'} icon={Clock} accent="#1f2429" />
                <KpiCard label="Période" value={monthly.month || `${MONTHS_FR[month - 1]} ${year}`} icon={Calendar} accent="#15803d" />
              </div>

              {/* Ranked lists */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <RankedCard title="Top opérateurs" items={monthly.operators} emptyText="Aucune intervention" />
                <RankedCard title="Top postes" items={monthly.substations} emptyText="Aucune intervention" />
              </div>

              {/* Observations */}
              {monthly.observations ? (
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Observations</p>
                  <p className="mt-2 text-sm text-foreground">{monthly.observations}</p>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function RankedCard({ title, items, emptyText }: { title: string; items: { name: string; count: number }[]; emptyText: string }) {
  const max = items.length > 0 ? Math.max(...items.map((i) => i.count)) : 0
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-sm font-bold tracking-tight text-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="mt-4 text-center text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {items.map((item, idx) => {
            const pct = max > 0 ? Math.round((item.count / max) * 100) : 0
            return (
              <li key={`${item.name}-${idx}`} className="flex items-center gap-3">
                <span className="w-5 text-right text-xs font-bold text-muted-foreground">{idx + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground" title={item.name}>{item.name}</span>
                    <span className="text-xs font-bold text-foreground">{item.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn('h-full rounded-full')}
                      style={{ width: `${pct}%`, backgroundColor: '#c8202f' }}
                    />
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
