'use client'

import { useState, useEffect } from 'react'
import {
  LayoutDashboard, Plus, History, BarChart3, Archive, Settings,
  LogOut, Menu, X, ChevronDown, ChevronRight, FileBarChart, Building2, Boxes,
  Sun, Moon, ClipboardList, FileText, UserCircle, CalendarDays,
  BookOpen, PenLine, Search,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RoleBadge } from '@/components/amendis/badges'
import { cn } from '@/lib/utils'
import { useTheme } from '@/hooks/use-theme'
import { GlobalSearch } from '@/components/app/global-search'
import { api, type User } from '@/lib/api-client'

export type View =
  | 'dashboard'
  | 'new'
  | 'history'
  | 'calendar'
  | 'journal-new'
  | 'journal-history'
  | 'postes'
  | 'equipments'
  | 'templates'
  | 'reports'
  | 'stats'
  | 'activity'
  | 'backups'
  | 'profile'
  | 'settings'

interface NavItem {
  id: View
  label: string
  icon: LucideIcon
  group?: string
  children?: { id: View; label: string; icon: LucideIcon }[]
}

const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  {
    id: 'new', label: 'Interventions', icon: ClipboardList,
    children: [
      { id: 'new', label: 'Nouvelle intervention', icon: Plus },
      { id: 'history', label: 'Toutes les interventions', icon: History },
    ],
  },
  { id: 'calendar', label: 'Historique', icon: CalendarDays },
  {
    id: 'journal-new', label: 'Journal de poste', icon: BookOpen,
    children: [
      { id: 'journal-new', label: 'Nouvelle note', icon: PenLine },
      { id: 'journal-history', label: 'Historique du journal', icon: Search },
    ],
  },
  { id: 'postes', label: 'Postes', icon: Building2 },
  { id: 'equipments', label: 'Équipements', icon: Boxes },
  { id: 'reports', label: 'Rapports', icon: FileBarChart },
  { id: 'stats', label: 'Statistiques', icon: BarChart3 },
  { id: 'backups', label: 'Sauvegardes', icon: Archive },
  { id: 'settings', label: 'Paramètres', icon: Settings },
]

export const VIEW_TITLES: Record<View, string> = {
  dashboard: 'Tableau de bord',
  new: 'Nouvelle intervention',
  history: 'Historique des interventions',
  calendar: 'Calendrier des interventions',
  'journal-new': 'Nouvelle note du journal',
  'journal-history': 'Historique du journal de poste',
  postes: 'Postes',
  equipments: 'Équipements',
  templates: 'Modèles d\'intervention',
  reports: 'Rapports',
  stats: 'Statistiques',
  activity: "Journal d'activité",
  backups: 'Sauvegardes',
  profile: 'Mon profil',
  settings: 'Paramètres',
}

const AMENDIS_RED = '#c8202f'
const CHARCOAL = '#1f2429'
const SIDEBAR_W = 272

export function AppShell({
  user,
  view,
  onView,
  onLogout,
  children,
}: {
  user: User
  view: View
  onView: (v: View) => void
  onLogout: () => void
  children: React.ReactNode
}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['Interventions', 'Journal de poste']))

  // Lock scroll when drawer open on mobile
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  const go = (v: View) => {
    onView(v)
    setDrawerOpen(false)
  }

  const toggleGroup = (label: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  // Determine which groups should be expanded based on current view
  useEffect(() => {
    if (view === 'new' || view === 'history') {
      setExpandedGroups(prev => new Set(prev).add('Interventions'))
    }
    if (view === 'journal-new' || view === 'journal-history') {
      setExpandedGroups(prev => new Set(prev).add('Journal de poste'))
    }
  }, [view])

  const sidebarW = collapsed ? 72 : SIDEBAR_W

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile top bar */}
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden"
        style={{ backgroundColor: CHARCOAL }}
      >
        <div className="flex items-center gap-2 text-white">
          <img
            src="/assets/amendis-veolia-logo.png"
            alt="Amendis Veolia"
            className="h-12 w-auto object-contain"
          />
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle variant="mobile" />
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Ouvrir le menu"
            className="rounded-md p-2 text-white transition-colors hover:bg-white/10"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </header>

      {/* Desktop sidebar - FIXED */}
      <Sidebar
        view={view}
        onView={go}
        user={user}
        onLogout={onLogout}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        expandedGroups={expandedGroups}
        onToggleGroup={toggleGroup}
        className="hidden lg:flex"
      />

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 animate-fade-in"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <Sidebar
            view={view}
            onView={go}
            user={user}
            onLogout={onLogout}
            collapsed={false}
            expandedGroups={expandedGroups}
            onToggleGroup={toggleGroup}
            onClose={() => setDrawerOpen(false)}
            className="flex animate-slide-in-left"
          />
        </div>
      )}

      {/* Main content area - scrolls independently, offset for fixed sidebar */}
      <div
        className="main-content-offset flex min-w-0 flex-1 flex-col transition-[margin] duration-300"
      >
        {/* Dynamic margin for sidebar */}
        <style>{`@media (min-width: 1024px) { .main-content-offset { margin-left: ${sidebarW}px; } }`}</style>
        {/* Desktop topbar */}
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-border bg-card/80 px-6 backdrop-blur lg:flex">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-xs text-muted-foreground">
                {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(new Date())}
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-foreground">{VIEW_TITLES[view]}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <GlobalSearch onNavigate={(v) => go(v)} />
            <ThemeToggle />
            <div className="flex items-center gap-2.5 rounded-full border border-border bg-background px-3 py-1.5">
              <div
                className="flex size-8 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: AMENDIS_RED }}
              >
                {user.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold text-foreground">{user.full_name}</span>
                <RoleBadge role={user.role} className="mt-0.5 self-start" />
              </div>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 pt-[4.5rem] lg:p-6 lg:pt-6">
          <div className="mx-auto max-w-[1400px] animate-fade-in">{children}</div>
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t border-border bg-card px-6 py-3 text-center text-xs text-muted-foreground">
          <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-1 sm:flex-row">
            <span>&copy; {new Date().getFullYear()} Amendis &middot; Smart Logbook &middot; Gestion num&eacute;rique des interventions</span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: '#15803d' }} />
              Syst&egrave;me op&eacute;rationnel
            </span>
          </div>
        </footer>
      </div>
    </div>
  )
}

function Sidebar({
  view,
  onView,
  user,
  onLogout,
  onClose,
  collapsed = false,
  onToggleCollapse,
  expandedGroups,
  onToggleGroup,
  className,
}: {
  view: View
  onView: (v: View) => void
  user: User
  onLogout: () => void
  onClose?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
  expandedGroups: Set<string>
  onToggleGroup: (label: string) => void
  className?: string
}) {
  const isExpanded = (label: string) => expandedGroups.has(label)
  const isChildActive = (item: NavItem) => item.children?.some(c => c.id === view) ?? false

  return (
    <aside
      className={cn(
        'flex-col text-white transition-all duration-300',
        collapsed ? 'w-[72px]' : 'w-[272px]',
        className,
      )}
      style={{
        backgroundColor: CHARCOAL,
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100vh',
        zIndex: 35,
      }}
    >
      {/* Brand header */}
      <div className={cn(
        'flex items-center border-b border-white/10 px-4 shrink-0',
        collapsed ? 'justify-center py-3' : 'justify-between gap-2 px-5 py-5',
      )}>
        {!collapsed && (
          <img
            src="/assets/amendis-veolia-logo.png"
            alt="Amendis Veolia"
            className="h-[52px] w-auto object-contain"
          />
        )}
        {collapsed && (
          <img
            src="/assets/amendis-veolia-logo.png"
            alt="Amendis Veolia"
            className="h-8 w-auto object-contain"
          />
        )}
        {onClose && !collapsed && (
          <button
            onClick={onClose}
            aria-label="Fermer le menu"
            className="rounded-md p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" />
          </button>
        )}
        {onToggleCollapse && !onClose && (
          <button
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
            className={cn(
              'rounded-md p-1.5 text-white/50 transition-all duration-200 hover:bg-white/10 hover:text-white',
              collapsed && 'hidden',
            )}
          >
            <ChevronRight className={cn('size-4 transition-transform duration-300', collapsed ? '' : 'rotate-180')} />
          </button>
        )}
      </div>

      {/* Nav - scrollable if overflow */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {!collapsed && (
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Navigation</p>
        )}
        <div className="flex flex-col gap-0.5">
          {NAV.map((item) => {
            const Icon = item.icon
            const active = view === item.id || isChildActive(item)
            const hasChildren = item.children && item.children.length > 0

            // Collapsed mode - just show icon
            if (collapsed && !onClose) {
              return (
                <button
                  key={item.id}
                  onClick={() => hasChildren ? (onToggleGroup?.(item.label), onView(item.children![0].id)) : onView(item.id)}
                  className={cn(
                    'group relative flex size-11 items-center justify-center rounded-lg transition-all duration-200 mx-auto',
                    active ? 'bg-white/10' : 'hover:bg-white/5',
                  )}
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full"
                      style={{ backgroundColor: AMENDIS_RED }}
                    />
                  )}
                  <Icon
                    className={cn('size-4.5 shrink-0 transition-colors', active ? 'text-white' : 'text-white/50 group-hover:text-white/80')}
                    style={active ? { color: '#ff8a93' } : undefined}
                  />
                </button>
              )
            }

            return (
              <div key={item.id}>
                <button
                  onClick={() => {
                    if (hasChildren) {
                      onToggleGroup?.(item.label)
                      // Also navigate to first child if not already in group
                      if (!isChildActive(item)) {
                        onView(item.children![0].id)
                      }
                    } else {
                      onView(item.id)
                    }
                  }}
                  className={cn(
                    'group relative flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-all duration-200',
                    active && !hasChildren
                      ? 'bg-white/10 text-white'
                      : active && hasChildren
                        ? 'text-white'
                        : 'text-white/60 hover:bg-white/5 hover:text-white/90',
                  )}
                  aria-current={active && !hasChildren ? 'page' : undefined}
                >
                  {/* Active accent bar */}
                  {active && !hasChildren && (
                    <span
                      className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full"
                      style={{ backgroundColor: AMENDIS_RED }}
                    />
                  )}
                  <Icon
                    className={cn('size-4 shrink-0 transition-colors', active ? 'text-white' : 'text-white/50 group-hover:text-white/80')}
                    style={active ? { color: '#ff8a93' } : undefined}
                  />
                  <span className="truncate flex-1">{item.label}</span>
                  {hasChildren && (
                    <ChevronDown
                      className={cn(
                        'size-3.5 shrink-0 text-white/40 transition-transform duration-200',
                        isExpanded(item.label) && 'rotate-180',
                      )}
                    />
                  )}
                </button>

                {/* Children */}
                {hasChildren && isExpanded(item.label) && (
                  <div className="ml-3 mt-0.5 flex flex-col gap-0.5 border-l border-white/8 pl-3">
                    {item.children!.map((child) => {
                      const ChildIcon = child.icon
                      const childActive = view === child.id
                      return (
                        <button
                          key={child.id}
                          onClick={() => onView(child.id)}
                          className={cn(
                            'group relative flex min-h-[36px] items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-all duration-200',
                            childActive
                              ? 'bg-white/10 text-white'
                              : 'text-white/50 hover:bg-white/5 hover:text-white/80',
                          )}
                          aria-current={childActive ? 'page' : undefined}
                        >
                          {childActive && (
                            <span
                              className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full"
                              style={{ backgroundColor: AMENDIS_RED }}
                            />
                          )}
                          <ChildIcon
                            className={cn('size-3.5 shrink-0 transition-colors', childActive ? 'text-white' : 'text-white/40 group-hover:text-white/70')}
                            style={childActive ? { color: '#ff8a93' } : undefined}
                          />
                          <span className="truncate">{child.label}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </nav>

      {/* Collapse toggle (bottom) */}
      {onToggleCollapse && !onClose && collapsed && (
        <div className="shrink-0 px-2 pb-2">
          <button
            onClick={onToggleCollapse}
            aria-label="Agrandir le menu"
            className="flex w-full items-center justify-center rounded-lg p-2 text-white/40 transition-colors hover:bg-white/5 hover:text-white/70"
          >
            <ChevronRight className="size-4 rotate-180" />
          </button>
        </div>
      )}

      {/* User + logout - FIXED at bottom */}
      <div className={cn(
        'shrink-0 border-t border-white/10 p-3',
        collapsed && 'flex flex-col items-center',
      )}>
        {!collapsed ? (
          <>
            <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5">
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: AMENDIS_RED }}
              >
                {user.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
                <p className="text-xs text-white/50">{user.role === 'CHEF' ? 'Chef' : 'Op\u00e9rateur'}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="mt-2 flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-white/60 transition-all duration-200 hover:bg-red-500/10 hover:text-white"
            >
              <LogOut className="size-4" />
              <span>D&eacute;connexion</span>
            </button>
          </>
        ) : (
          <>
            <div
              className="flex size-9 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: AMENDIS_RED }}
              title={user.full_name}
            >
              {user.full_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
            </div>
            <button
              onClick={onLogout}
              className="mt-2 rounded-lg p-2 text-white/50 transition-colors hover:bg-red-500/10 hover:text-white"
              title="D&eacute;connexion"
            >
              <LogOut className="size-4" />
            </button>
          </>
        )}
      </div>
    </aside>
  )
}

function ThemeToggle({ variant = 'desktop' }: { variant?: 'desktop' | 'mobile' }) {
  const { theme, toggle, mounted } = useTheme()
  if (!mounted) {
    return <div className="size-9" />
  }
  const isDark = theme === 'dark'
  const isMobile = variant === 'mobile'

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      className={cn(
        'flex items-center justify-center rounded-md transition-all duration-200',
        isMobile
          ? 'size-9 text-white hover:bg-white/10'
          : 'size-9 border border-border bg-background text-foreground hover:bg-accent',
      )}
    >
      {isDark ? (
        <Sun className="size-4.5" />
      ) : (
        <Moon className="size-4.5" />
      )}
    </button>
  )
}
