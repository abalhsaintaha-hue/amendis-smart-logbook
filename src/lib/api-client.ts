// Frontend API client for Amendis Smart Logbook

export type Role = 'CHEF' | 'OPERATOR'
export type Status = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED'
export type Priority = 'Faible' | 'Moyen' | 'Élevé' | 'Critique'

export interface User {
  id: string
  first_name: string | null
  last_name: string | null
  full_name: string
  login_id: string | null
  username: string
  role: Role
  is_active: boolean
  created_at: string
}

export interface NamedEntity {
  id: string
  name: string
  is_active: boolean
}

export interface Intervention {
  id: string
  intervention_reference: string
  date: string
  start_time: string
  end_time: string | null
  operator_id: string
  substation_id: string
  equipment_id: string
  priority: Priority
  type: string
  custom_equipment: string | null
  custom_intervention_type: string | null
  description: string
  actions_taken: string | null
  status: Status
  comments: string | null
  created_at: string
  updated_at: string
  duration: string
  operator: User
  substation: NamedEntity
  equipment: NamedEntity
}

export interface ReferenceData {
  users: User[]
  substations: NamedEntity[]
  equipments: NamedEntity[]
  types: string[]
  priorities: Priority[]
  statuses: { value: Status; label: string }[]
}

export interface DashboardStats {
  today_count: number
  open_incidents: number
  predictive_maintenance: number
  corrective_maintenance: number
  average_duration: string
  max_duration: string
  outages_count: number
  consignations_count: number
  tests_count: number
  network_availability: string
  total_interventions: number
  period?: string
  date_from?: string | null
  date_to?: string | null
  previous_count?: number | null
  trend?: number | null
  incidents_trend?: number | null
  predictive_trend?: number | null
  corrective_trend?: number | null
  by_day: { name: string; value: number }[]
  by_month: { name: string; value: number }[]
  by_substation: { name: string; value: number }[]
  by_operator: { name: string; value: number }[]
  by_type: { name: string; value: number }[]
  by_priority: { name: string; value: number }[]
  by_status: { name: string; value: number }[]
}

export interface ActivityLog {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string | null
  description: string
  metadata: Record<string, any> | null
  created_at: string
  user: { id: string; full_name: string; role: Role } | null
}

export interface PostLog {
  id: string
  title: string
  date: string
  time: string
  operator_id: string
  substation_id: string
  content: string
  operator: { id: string; full_name: string; role: Role }
  substation: { id: string; name: string }
  created_at: string
  updated_at: string
}

export interface InterventionTemplate {
  id: string
  name: string
  user_id: string
  substation_id: string | null
  substation_name: string | null
  equipment_id: string | null
  equipment_name: string | null
  priority: string
  type: string
  description: string
  actions_taken: string | null
  comments: string | null
  is_shared: boolean
  is_owner: boolean
  created_at: string
  updated_at: string
}

export interface InterventionPayload {
  date: string
  start_time: string
  end_time?: string | null
  operator_id: string
  substation_id: string
  equipment_id: string
  priority: string
  type: string
  custom_equipment?: string | null
  custom_intervention_type?: string | null
  description: string
  actions_taken?: string | null
  status: string
  comments?: string | null
}

const TOKEN_KEY = 'amendis_token'

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string) {
  if (typeof window === 'undefined') return
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`/api${path}`, { ...options, headers })
  } catch (err) {
    // Network error (server unreachable, CORS, etc.)
    throw new Error('Serveur inaccessible. Vérifiez votre connexion ou réessayez.')
  }

  // Safely parse response body — handle non-JSON responses (HTML error pages, etc.)
  let body: any = null
  try {
    const text = await res.text()
    body = text ? JSON.parse(text) : null
  } catch {
    // Response is not valid JSON (e.g., HTML error page from Next.js)
    if (!res.ok) {
      throw new Error('Erreur serveur. Veuillez réessayer.')
    }
    throw new Error('Réponse inattendue du serveur.')
  }

  if (!res.ok) {
    const detail = body?.detail || 'Une erreur est survenue. Veuillez réessayer.'
    throw new Error(detail)
  }
  return body as T
}

export const api = {
  async login(username: string, password: string) {
    const data = await request<{ access_token: string; token_type: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    setToken(data.access_token)
    return data
  },
  async register(payload: { first_name: string; last_name: string; password: string; confirm_password: string; role: Role }) {
    const data = await request<{ message: string; login_id: string; access_token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    if (data.access_token) setToken(data.access_token)
    return data
  },
  logout() {
    clearToken()
  },
  changePassword: (payload: { current_password: string; new_password: string; confirm_password: string }) =>
    request<{ message: string }>('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request<User>('/auth/me'),
  reference: () => request<ReferenceData>('/reference'),
  stats: (query = '') => request<DashboardStats>(`/dashboard/statistics${query}`),
  interventions: (query = '') => request<{ total: number; page: number; page_size: number; items: Intervention[] }>(`/interventions${query}`),
  createIntervention: (payload: InterventionPayload) => request<Intervention>('/interventions', { method: 'POST', body: JSON.stringify(payload) }),
  updateIntervention: (id: string, payload: InterventionPayload) => request<Intervention>(`/interventions/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteIntervention: (id: string) => request<{ message: string }>(`/interventions/${id}`, { method: 'DELETE' }),
  duplicateIntervention: (id: string) =>
    request<Intervention>(`/interventions/${id}/duplicate`, { method: 'POST' }),
  bulkDelete: (ids: string[]) =>
    request<{ message: string; count: number }>('/interventions/bulk-delete', { method: 'POST', body: JSON.stringify({ ids }) }),
  bulkStatusChange: (ids: string[], status: Status) =>
    request<{ message: string; count: number; status: string }>('/interventions/bulk-status', { method: 'POST', body: JSON.stringify({ ids, status }) }),
  bulkAssign: (ids: string[], operatorId: string) =>
    request<{ message: string; count: number; operator: string }>('/interventions/bulk-assign', { method: 'POST', body: JSON.stringify({ ids, operator_id: operatorId }) }),
  updateInterventionStatus: (id: string, status: Status) =>
    request<Intervention>(`/interventions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  dailyReport: (day?: string) => request<any[]>(`/reports/daily${day ? `?day=${day}` : ''}`),
  monthlyReport: (year?: number, month?: number) => {
    const now = new Date()
    const y = year ?? now.getFullYear()
    const m = month ?? now.getMonth() + 1
    return request<any>(`/reports/monthly?year=${y}&month=${m}`)
  },
  backups: () => request<any[]>('/backups'),
  createBackup: () => request<any>('/backups', { method: 'POST' }),
  activities: (query = '') => request<{ total: number; returned: number; page: number; page_size: number; total_pages: number; items: ActivityLog[] }>(`/activities${query}`),
  profile: () => request<any>('/profile'),
  calendar: (year: number, month: number) => request<any>(`/interventions/calendar?year=${year}&month=${month}`),
  templates: () => request<{ total: number; items: InterventionTemplate[] }>(`/templates`),
  createTemplate: (payload: any) => request<InterventionTemplate>('/templates', { method: 'POST', body: JSON.stringify(payload) }),
  updateTemplate: (id: string, payload: any) => request<InterventionTemplate>(`/templates/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteTemplate: (id: string) => request<{ message: string }>(`/templates/${id}`, { method: 'DELETE' }),
  async exportExcel(params?: { columns?: string[]; date_from?: string; date_to?: string; ids?: string[] }) {
    const query = buildExportQuery(params)
    return downloadFile(`/export/excel${query}`, 'Historique_Interventions_Amendis.xlsx')
  },
  async exportPdf(params?: { date_from?: string; date_to?: string; ids?: string[] }) {
    const query = buildExportQuery(params)
    return downloadFile(`/export/pdf${query}`, 'Rapport_Interventions_Amendis.pdf')
  },
  // Post logs (Journal de poste)
  postLogs: (query = '') => request<{ total: number; page: number; page_size: number; items: PostLog[] }>(`/post-logs${query}`),
  createPostLog: (payload: { title: string; date: string; time: string; operator_id: string; substation_id: string; content: string }) =>
    request<PostLog>('/post-logs', { method: 'POST', body: JSON.stringify(payload) }),
  updatePostLog: (id: string, payload: { title?: string; date?: string; time?: string; substation_id?: string; content?: string }) =>
    request<PostLog>(`/post-logs/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePostLog: (id: string) => request<{ message: string }>(`/post-logs/${id}`, { method: 'DELETE' }),
  async exportPostLogsPdf(ids?: string[]) {
    const query = ids && ids.length > 0 ? `?ids=${ids.join(',')}` : ''
    return downloadFile(`/post-logs/export${query}`, 'Journal_Poste_Amendis.pdf')
  },
  // Equipments
  createEquipment: (payload: { name: string }) =>
    request<NamedEntity>('/equipments', { method: 'POST', body: JSON.stringify(payload) }),
}

function buildExportQuery(params?: { columns?: string[]; date_from?: string; date_to?: string; ids?: string[] }): string {
  if (!params) return ''
  const parts: string[] = []
  if (params.columns && params.columns.length > 0) parts.push(`columns=${params.columns.join(',')}`)
  if (params.date_from) parts.push(`date_from=${params.date_from}`)
  if (params.date_to) parts.push(`date_to=${params.date_to}`)
  if (params.ids && params.ids.length > 0) parts.push(`ids=${params.ids.join(',')}`)
  return parts.length > 0 ? `?${parts.join('&')}` : ''
}

async function downloadFile(path: string, filename: string) {
  const token = getToken()
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
  } catch {
    throw new Error('Serveur inaccessible. Vérifiez votre connexion ou réessayez.')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: 'Erreur serveur.' }))
    throw new Error(body.detail || 'Erreur serveur.')
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export const STATUS_LABELS: Record<Status, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
}

export function displayStatus(s: string): string {
  return STATUS_LABELS[s as Status] ?? s
}
