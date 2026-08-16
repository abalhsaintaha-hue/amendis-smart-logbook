'use client'

import { useState, useEffect, useCallback } from 'react'
import { AuthFlow } from '@/components/auth/auth-flow'
import { AppShell, type View } from '@/components/app/app-shell'
import { Dashboard, type DashboardPeriod } from '@/components/views/dashboard'
import { InterventionForm } from '@/components/views/intervention-form'
import { HistoryView } from '@/components/views/history-view'
import ReportsView from '@/components/views/reports-view'
import StatsView from '@/components/views/stats-view'
import BackupsView from '@/components/views/backups-view'
import SettingsView from '@/components/views/settings-view'
import ActivityLogView from '@/components/views/activity-log-view'
import { TemplatesView } from '@/components/views/templates-view'
import { ProfileView } from '@/components/views/profile-view'
import { CalendarView } from '@/components/views/calendar-view'
import { PostesView, EquipmentsView } from '@/components/views/reference-views'
import { JournalForm } from '@/components/views/journal-form'
import { JournalHistory } from '@/components/views/journal-history'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, X } from 'lucide-react'
import { api, type User, type ReferenceData, type DashboardStats, type Intervention, type InterventionTemplate } from '@/lib/api-client'

export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [view, setView] = useState<View>('dashboard')
  const [reference, setReference] = useState<ReferenceData | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [interventions, setInterventions] = useState<Intervention[]>([])
  const [editing, setEditing] = useState<Intervention | null>(null)
  const [templateToApply, setTemplateToApply] = useState<InterventionTemplate | null>(null)
  const [error, setError] = useState('')
  const [booting, setBooting] = useState(true)
  const [dashboardPeriod, setDashboardPeriod] = useState<DashboardPeriod>('all')

  const showError = useCallback((msg: string) => {
    setError(msg)
    window.setTimeout(() => setError(''), 6000)
  }, [])

  const load = useCallback(async () => {
    try {
      const [me, ref, stat, list] = await Promise.all([
        api.me(),
        api.reference(),
        api.stats(`?period=${dashboardPeriod}`),
        api.interventions(),
      ])
      setUser(me)
      setReference(ref)
      setStats(stat)
      setInterventions(list.items)
    } catch {
      setUser(null)
    } finally {
      setBooting(false)
    }
  }, [dashboardPeriod])

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('amendis_token') : null
    if (token) {
      load()
    } else {
      setBooting(false)
    }
  }, [load])

  const refresh = useCallback(async () => {
    try {
      const [stat, list] = await Promise.all([api.stats(`?period=${dashboardPeriod}`), api.interventions()])
      setStats(stat)
      setInterventions(list.items)
    } catch (err) {
      showError((err as Error).message)
    }
  }, [showError, dashboardPeriod])

  const refreshReference = useCallback(async () => {
    try {
      const ref = await api.reference()
      setReference(ref)
    } catch (err) {
      showError((err as Error).message)
    }
  }, [showError])

  const refreshStats = useCallback(async (period: DashboardPeriod) => {
    try {
      const stat = await api.stats(`?period=${period}`)
      setStats(stat)
    } catch (err) {
      showError((err as Error).message)
    }
  }, [showError])

  const go = (target: View) => {
    setView(target)
    if (target !== 'new') {
      setEditing(null)
      setTemplateToApply(null)
    }
  }

  // Booting state
  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-5">
          <img
            src="/assets/amendis-veolia-logo.png"
            alt="Amendis Veolia"
            className="h-16 w-auto object-contain animate-pulse"
          />
          <span className="size-5 animate-spin rounded-full border-2 border-muted border-t-foreground" />
          <p className="text-sm font-medium text-muted-foreground">Chargement d'Amendis Smart Logbook...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!user) {
    return <AuthFlow onAuthenticated={load} />
  }

  // Authenticated app shell
  return (
    <AppShell
      user={user}
      view={view}
      onView={go}
      onLogout={() => {
        api.logout()
        setUser(null)
        setReference(null)
        setStats(null)
        setInterventions([])
        setEditing(null)
      }}
    >
      {error && (
        <Alert className="mb-4 border-destructive/30 bg-destructive/5">
          <AlertCircle className="size-4 text-destructive" />
          <AlertTitle className="text-destructive">Erreur</AlertTitle>
          <AlertDescription className="text-destructive">{error}</AlertDescription>
          <button
            onClick={() => setError('')}
            className="absolute right-3 top-3 rounded-md p-1 text-destructive/70 hover:bg-destructive/10"
            aria-label="Fermer"
          >
            <X className="size-3.5" />
          </button>
        </Alert>
      )}

      {view === 'dashboard' && stats && (
        <Dashboard
          stats={stats}
          interventions={interventions}
          onView={go}
          period={dashboardPeriod}
          onPeriodChange={(p) => {
            setDashboardPeriod(p)
            refreshStats(p)
          }}
        />
      )}

      {view === 'new' && reference && (
        <InterventionForm
          reference={reference}
          user={user}
          editing={editing}
          template={templateToApply}
          onDone={async () => {
            setEditing(null)
            setTemplateToApply(null)
            go('history')
            await refresh()
          }}
          onError={showError}
        />
      )}

      {view === 'history' && reference && (
        <HistoryView
          reference={reference}
          interventions={interventions}
          reload={refresh}
          onEdit={(item) => {
            setEditing(item)
            go('new')
          }}
        />
      )}

      {view === 'postes' && (
        <PostesView reference={reference} />
      )}

      {view === 'calendar' && (
        <CalendarView
          onEdit={(item) => {
            setEditing(item)
            go('new')
          }}
        />
      )}

      {view === 'equipments' && (
        <EquipmentsView reference={reference} onRefresh={refreshReference} />
      )}

      {view === 'templates' && (
        <TemplatesView
          reference={reference}
          user={user}
          onUseTemplate={(template) => {
            setEditing(null)
            setTemplateToApply(template)
            go('new')
          }}
        />
      )}

      {view === 'reports' && <ReportsView />}

      {view === 'stats' && stats && <StatsView stats={stats} />}

      {view === 'activity' && <ActivityLogView />}

      {view === 'backups' && <BackupsView onError={showError} />}

      {view === 'profile' && <ProfileView user={user} />}

      {view === 'settings' && (
        <SettingsView reference={reference} user={user} />
      )}

      {/* Journal de poste views */}
      {view === 'journal-new' && reference && (
        <JournalForm
          reference={reference}
          user={user}
          onDone={() => go('journal-history')}
          onError={showError}
        />
      )}

      {view === 'journal-history' && reference && (
        <JournalHistory
          reference={reference}
          onNewNote={() => go('journal-new')}
          onError={showError}
        />
      )}

      {/* Fallback while data loads */}
      {((view === 'dashboard' || view === 'stats') && !stats) && (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <span className="size-6 animate-spin rounded-full border-2 border-muted border-t-foreground" />
          </CardContent>
        </Card>
      )}
      {(view === 'new' || view === 'history') && !reference && (
        <Card>
          <CardContent className="flex items-center justify-center py-16">
            <span className="size-6 animate-spin rounded-full border-2 border-muted border-t-foreground" />
          </CardContent>
        </Card>
      )}
    </AppShell>
  )
}
