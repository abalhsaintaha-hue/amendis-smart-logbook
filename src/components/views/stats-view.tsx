'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { BarChart3, Users, PieChart as PieIcon, Activity, AlertTriangle, Building2 } from 'lucide-react'
import {
  Card, CardHeader, CardTitle, CardContent,
} from '@/components/ui/card'
import type { DashboardStats } from '@/lib/api-client'

const COLORS = ['#c8202f', '#1f2429', '#6b7280', '#d97706', '#15803d', '#9ca3af', '#dc2626']
const PRIMARY = '#c8202f'
const CHARCOAL = '#1f2429'
const GRID = '#e4e7eb'
const TICK = '#6b7280'

const tooltipStyle: React.CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #e4e7eb',
  borderRadius: '8px',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
}

interface ChartProps {
  title: string
  icon: typeof BarChart3
  data: { name: string; value: number }[]
  children: React.ReactNode
}

function ChartCard({ title, icon: Icon, data, children }: ChartProps) {
  const empty = !data || data.length === 0 || data.every((d) => !d.value)
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <span
            className="flex size-8 items-center justify-center rounded-md"
            style={{ backgroundColor: '#1f2429' }}
          >
            <Icon className="size-4 text-white" />
          </span>
          <CardTitle className="text-lg font-bold tracking-tight">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {empty ? (
          <div className="flex h-[280px] items-center justify-center">
            <p className="text-sm text-muted-foreground">Aucune donnée disponible</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            {children as React.ReactElement}
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

export default function StatsView({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Interventions par mois */}
      <ChartCard title="Interventions par mois" icon={BarChart3} data={stats.by_month}>
        <BarChart data={stats.by_month} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12, stroke: TICK }} axisLine={{ stroke: GRID }} tickLine={false} />
          <YAxis tick={{ fontSize: 12, stroke: TICK }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(200,32,47,0.05)' }} />
          <Bar dataKey="value" fill={PRIMARY} radius={[4, 4, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ChartCard>

      {/* Interventions par opérateur (horizontal) */}
      <ChartCard title="Interventions par opérateur" icon={Users} data={stats.by_operator}>
        <BarChart data={stats.by_operator} layout="vertical" margin={{ top: 10, right: 16, left: 8, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 12, stroke: TICK }} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12, stroke: TICK }}
            axisLine={false}
            tickLine={false}
            width={110}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(200,32,47,0.05)' }} />
          <Bar dataKey="value" fill={PRIMARY} radius={[0, 4, 4, 0]} maxBarSize={28} />
        </BarChart>
      </ChartCard>

      {/* Répartition par type (donut) */}
      <ChartCard title="Répartition par type" icon={PieIcon} data={stats.by_type}>
        <PieChart>
          <Pie
            data={stats.by_type}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
          >
            {stats.by_type.map((_, idx) => (
              <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        </PieChart>
      </ChartCard>

      {/* Répartition par statut */}
      <ChartCard title="Répartition par statut" icon={Activity} data={stats.by_status}>
        <PieChart>
          <Pie
            data={stats.by_status}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={100}
            paddingAngle={2}
            label={({ name, percent }) => percent !== undefined ? `${name} (${Math.round(percent * 100)}%)` : name}
            labelLine={false}
          >
            {stats.by_status.map((_, idx) => (
              <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        </PieChart>
      </ChartCard>

      {/* Répartition par priorité */}
      <ChartCard title="Répartition par priorité" icon={AlertTriangle} data={stats.by_priority}>
        <BarChart data={stats.by_priority} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12, stroke: TICK }} axisLine={{ stroke: GRID }} tickLine={false} />
          <YAxis tick={{ fontSize: 12, stroke: TICK }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(200,32,47,0.05)' }} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
            {stats.by_priority.map((entry, idx) => {
              const color =
                entry.name === 'Critique' ? '#dc2626'
                  : entry.name === 'Élevé' ? '#d97706'
                    : entry.name === 'Moyen' ? '#ca8a04'
                      : '#15803d'
              return <Cell key={idx} fill={color} />
            })}
          </Bar>
        </BarChart>
      </ChartCard>

      {/* Interventions par poste (horizontal) */}
      <ChartCard title="Interventions par poste" icon={Building2} data={stats.by_substation}>
        <BarChart data={stats.by_substation} layout="vertical" margin={{ top: 10, right: 16, left: 8, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 12, stroke: TICK }} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12, stroke: TICK }}
            axisLine={false}
            tickLine={false}
            width={140}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(200,32,47,0.05)' }} />
          <Bar dataKey="value" fill={CHARCOAL} radius={[0, 4, 4, 0]} maxBarSize={28} />
        </BarChart>
      </ChartCard>
    </div>
  )
}
