'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, Inbox } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge, PriorityBadge } from '@/components/amendis/badges'
import { api, type Intervention } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

const DAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

interface DayCell {
  date: Date
  day: number
  isCurrentMonth: boolean
  interventions: any[]
}

export function CalendarView({
  onEdit,
}: {
  onEdit: (item: Intervention) => void
}) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth()) // 0-indexed
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const fetchCalendar = useCallback(async () => {
    setLoading(true)
    try {
      const result = await api.calendar(year, month + 1)
      setData(result)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => {
    fetchCalendar()
  }, [fetchCalendar])

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11)
      setYear((y) => y - 1)
    } else {
      setMonth((m) => m - 1)
    }
    setSelectedDay(null)
  }

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0)
      setYear((y) => y + 1)
    } else {
      setMonth((m) => m + 1)
    }
    setSelectedDay(null)
  }

  const goToday = () => {
    const today = new Date()
    setYear(today.getFullYear())
    setMonth(today.getMonth())
    setSelectedDay(null)
  }

  // Build calendar grid
  const cells: DayCell[] = []
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  // Adjust for Monday start (0=Mon, 6=Sun)
  const firstDayWeekday = (firstDay.getDay() + 6) % 7

  // Previous month's trailing days
  const prevMonthLastDay = new Date(year, month, 0).getDate()
  for (let i = firstDayWeekday - 1; i >= 0; i--) {
    const day = prevMonthLastDay - i
    const date = new Date(year, month - 1, day)
    const dateStr = date.toISOString().slice(0, 10)
    cells.push({
      date,
      day,
      isCurrentMonth: false,
      interventions: data?.by_day?.[dateStr] || [],
    })
  }

  // Current month days
  for (let day = 1; day <= lastDay.getDate(); day++) {
    const date = new Date(year, month, day)
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    cells.push({
      date,
      day,
      isCurrentMonth: true,
      interventions: data?.by_day?.[dateStr] || [],
    })
  }

  // Next month's leading days to fill the grid (6 rows = 42 cells)
  const remaining = 42 - cells.length
  for (let day = 1; day <= remaining; day++) {
    const date = new Date(year, month + 1, day)
    const dateStr = date.toISOString().slice(0, 10)
    cells.push({
      date,
      day,
      isCurrentMonth: false,
      interventions: data?.by_day?.[dateStr] || [],
    })
  }

  const todayStr = new Date().toISOString().slice(0, 10)
  const selectedDayInterventions = selectedDay ? (data?.by_day?.[selectedDay] || []) : []

  return (
    <div className="grid gap-5">
      {/* Calendar header */}
      <Card className="min-w-0 border-border">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div
              className="flex size-10 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${AMENDIS}15`, color: AMENDIS }}
            >
              <CalendarIcon className="size-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                {MONTHS_FR[month]} {year}
              </h2>
              <p className="text-xs text-muted-foreground">
                {data?.total || 0} intervention{(data?.total || 0) > 1 ? 's' : ''} ce mois-ci
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToday} className="gap-2 font-semibold">
              Aujourd'hui
            </Button>
            <Button variant="outline" size="icon" onClick={prevMonth} className="size-9" aria-label="Mois précédent">
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={nextMonth} className="size-9" aria-label="Mois suivant">
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Calendar grid */}
        <Card className="min-w-0 lg:col-span-2">
          <CardContent className="p-4">
            {loading ? (
              <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
                <span className="size-5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
                Chargement du calendrier...
              </div>
            ) : (
              <>
                {/* Day headers */}
                <div className="grid grid-cols-7 gap-1">
                  {DAYS_FR.map((day) => (
                    <div key={day} className="pb-2 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {day}
                    </div>
                  ))}
                </div>
                {/* Calendar cells */}
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((cell, i) => {
                    const dateStr = cell.date.toISOString().slice(0, 10)
                    const isToday = dateStr === todayStr
                    const isSelected = dateStr === selectedDay
                    const hasInterventions = cell.interventions.length > 0
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedDay(dateStr)}
                        className={cn(
                          'relative flex min-h-[72px] flex-col items-start gap-1 rounded-lg border p-1.5 text-left transition-all duration-150',
                          cell.isCurrentMonth ? 'border-border bg-card' : 'border-transparent bg-muted/30 opacity-50',
                          isSelected && 'ring-2',
                          isToday && !isSelected && 'border-2',
                        )}
                        style={{
                          borderColor: isToday && !isSelected ? AMENDIS : undefined,
                          ['--tw-ring-color' as any]: isSelected ? AMENDIS : undefined,
                        }}
                      >
                        <span
                          className={cn(
                            'text-xs font-bold',
                            isToday ? 'text-white' : cell.isCurrentMonth ? 'text-foreground' : 'text-muted-foreground',
                          )}
                          style={isToday ? { backgroundColor: AMENDIS, borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' } : undefined}
                        >
                          {cell.day}
                        </span>
                        {hasInterventions && (
                          <div className="flex w-full flex-col gap-0.5">
                            {cell.interventions.slice(0, 2).map((int) => (
                              <div
                                key={int.id}
                                className="flex items-center gap-1 truncate rounded px-1 py-0.5 text-[9px] font-medium"
                                style={{
                                  backgroundColor: int.priority === 'Critique' ? '#fee2e2' : int.priority === 'Élevé' ? '#fed7aa' : `${AMENDIS}15`,
                                  color: int.priority === 'Critique' ? '#dc2626' : int.priority === 'Élevé' ? '#c2410c' : AMENDIS,
                                }}
                                title={`${int.reference} - ${int.type}`}
                              >
                                <span
                                  className="size-1.5 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: int.status === 'COMPLETED' ? '#15803d' : int.status === 'IN_PROGRESS' ? '#d97706' : '#3b82f6',
                                  }}
                                />
                                <span className="truncate">{int.start_time}</span>
                              </div>
                            ))}
                            {cell.interventions.length > 2 && (
                              <span className="text-[9px] font-semibold text-muted-foreground">
                                +{cell.interventions.length - 2} autre{(cell.interventions.length - 2) > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Selected day details */}
        <Card className="min-w-0">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-base font-bold tracking-tight">
              {selectedDay
                ? new Date(selectedDay + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
                : 'Sélectionnez un jour'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {!selectedDay ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <CalendarIcon className="size-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">Cliquez sur un jour du calendrier</p>
                <p className="text-xs text-muted-foreground/70">pour voir les interventions de cette journée</p>
              </div>
            ) : selectedDayInterventions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <Inbox className="size-8 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">Aucune intervention</p>
                <p className="text-xs text-muted-foreground/70">ce jour-là</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {selectedDayInterventions.map((int: any) => (
                  <div
                    key={int.id}
                    className="cursor-pointer rounded-lg border border-border p-3 transition-all hover:border-foreground/20 hover:shadow-sm"
                    onClick={() => onEdit({
                      id: int.id,
                      intervention_reference: int.reference,
                      date: int.date,
                      start_time: int.start_time,
                      end_time: int.end_time,
                      operator_id: '',
                      substation_id: '',
                      equipment_id: '',
                      priority: int.priority,
                      type: int.type,
                      custom_equipment: null,
                      custom_intervention_type: null,
                      description: '',
                      actions_taken: null,
                      status: int.status,
                      comments: null,
                      created_at: '',
                      updated_at: '',
                      duration: '',
                      operator: { id: '', first_name: null, last_name: null, full_name: int.operator, login_id: null, username: '', role: 'OPERATOR', is_active: true, created_at: '' },
                      substation: { id: '', name: int.substation, is_active: true },
                      equipment: { id: '', name: int.equipment, is_active: true },
                    } as Intervention)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-xs font-semibold text-foreground">{int.reference}</p>
                        <p className="mt-0.5 text-sm font-medium text-foreground">{int.type}</p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">{int.start_time}{int.end_time ? ` - ${int.end_time}` : ''}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <PriorityBadge priority={int.priority} />
                      <StatusBadge status={int.status} />
                    </div>
                    <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                      <p>👤 {int.operator}</p>
                      <p>📍 {int.substation}</p>
                      <p>🔧 {int.equipment}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Legend */}
      <Card className="min-w-0">
        <CardContent className="flex flex-wrap items-center gap-4 p-3">
          <span className="text-xs font-semibold text-muted-foreground">Légende :</span>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-blue-500" />
            <span className="text-xs text-muted-foreground">Ouverte</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" />
            <span className="text-xs text-muted-foreground">En cours</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" />
            <span className="text-xs text-muted-foreground">Terminée</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ backgroundColor: `${AMENDIS}15`, color: AMENDIS }}>
              Priorité
            </span>
            <span className="text-xs text-muted-foreground">Moyen/Faible</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ backgroundColor: '#fed7aa', color: '#c2410c' }}>
              Priorité
            </span>
            <span className="text-xs text-muted-foreground">Élevé</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded px-1.5 py-0.5 text-[10px] font-medium" style={{ backgroundColor: '#fee2e2', color: '#dc2626' }}>
              Priorité
            </span>
            <span className="text-xs text-muted-foreground">Critique</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
