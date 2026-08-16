import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/api-auth'
import { buildInterventionWhere, fetchInterventions } from '@/lib/interventions'
import { STATUS_LABELS } from '@/lib/reference-data'
import { logActivity } from '@/lib/activity'
import ExcelJS from 'exceljs'

export const runtime = 'nodejs'

interface ColumnDef {
  key: string
  label: string
}

const ALL_COLUMNS: Record<string, ColumnDef> = {
  reference: { key: 'reference', label: 'Référence intervention' },
  date: { key: 'date', label: 'Date' },
  start_time: { key: 'start_time', label: 'Heure début' },
  end_time: { key: 'end_time', label: 'Heure fin' },
  operator: { key: 'operator', label: 'Opérateur' },
  substation: { key: 'substation', label: 'Poste' },
  equipment: { key: 'equipment', label: 'Équipement' },
  type: { key: 'type', label: "Type d'intervention" },
  priority: { key: 'priority', label: 'Priorité' },
  status: { key: 'status', label: 'Statut' },
  duration: { key: 'duration', label: 'Durée' },
  description: { key: 'description', label: 'Description' },
  actions_taken: { key: 'actions_taken', label: 'Actions réalisées' },
  comments: { key: 'comments', label: 'Commentaires' },
  created_at: { key: 'created_at', label: 'Date de création' },
  updated_at: { key: 'updated_at', label: 'Date de modification' },
}

const DEFAULT_COLUMNS = [
  'reference', 'date', 'start_time', 'end_time', 'operator', 'substation',
  'equipment', 'type', 'priority', 'status', 'duration',
]

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const columnsParam = url.searchParams.get('columns')
  const date_from = url.searchParams.get('date_from') || undefined
  const date_to = url.searchParams.get('date_to') || undefined
  const idsParam = url.searchParams.get('ids')

  // Determine which columns to export
  let columnKeys: string[]
  if (columnsParam) {
    columnKeys = columnsParam.split(',').filter((c) => ALL_COLUMNS[c])
  } else {
    columnKeys = DEFAULT_COLUMNS
  }

  if (columnKeys.length === 0) {
    columnKeys = DEFAULT_COLUMNS
  }

  // Build where clause
  const where = buildInterventionWhere({ date_from, date_to })

  // If ids provided, filter by ids
  if (idsParam) {
    const ids = idsParam.split(',').filter(Boolean)
    if (ids.length > 0) {
      // @ts-ignore - Prisma supports AND with id filter
      where.id = { in: ids }
    }
  }

  try {
  const items = await fetchInterventions(where)

  const wb = new ExcelJS.Workbook()
  wb.creator = 'Amendis Smart Logbook'
  wb.created = new Date()
  const ws = wb.addWorksheet('Historique')

  const selectedColumns = columnKeys.map((key) => ALL_COLUMNS[key])
  ws.columns = selectedColumns.map((col) => ({ header: col.label, key: col.key, width: 18 }))

  // Header styling
  ws.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2429' } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFC8202F' } },
      bottom: { style: 'thin', color: { argb: 'FFC8202F' } },
    }
  })

  for (const item of items) {
    const duration = item.endTime ? `${item.startTime} - ${item.endTime}` : 'En cours'
    const rowData: Record<string, any> = {}
    for (const col of selectedColumns) {
      switch (col.key) {
        case 'reference': rowData[col.key] = item.interventionReference; break
        case 'date': rowData[col.key] = item.date.toISOString().slice(0, 10); break
        case 'start_time': rowData[col.key] = item.startTime; break
        case 'end_time': rowData[col.key] = item.endTime || ''; break
        case 'operator': rowData[col.key] = item.operator.fullName; break
        case 'substation': rowData[col.key] = item.substation.name; break
        case 'equipment': rowData[col.key] = item.customEquipment || item.equipment.name; break
        case 'type': rowData[col.key] = item.customInterventionType || item.type; break
        case 'priority': rowData[col.key] = item.priority; break
        case 'status': rowData[col.key] = STATUS_LABELS[item.status] || item.status; break
        case 'duration': rowData[col.key] = duration; break
        case 'description': rowData[col.key] = item.description; break
        case 'actions_taken': rowData[col.key] = item.actionsTaken || ''; break
        case 'comments': rowData[col.key] = item.comments || ''; break
        case 'created_at': rowData[col.key] = item.createdAt.toISOString(); break
        case 'updated_at': rowData[col.key] = item.updatedAt.toISOString(); break
      }
    }
    ws.addRow(rowData)
  }

  ws.views = [{ state: 'frozen', ySplit: 1 }]
  if (ws.columnCount) {
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } }
  }

  const buffer = await wb.xlsx.writeBuffer()

  await logActivity({
    userId: user.id,
    action: 'EXPORT',
    entityType: 'export',
    description: `Export Excel généré (${items.length} interventions, ${columnKeys.length} colonnes)`,
    metadata: { format: 'excel', count: items.length, columns: columnKeys.length, filename: 'Historique_Interventions_Amendis.xlsx' },
  })

  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="Historique_Interventions_Amendis.xlsx"',
    },
  })
  } catch (err) {
    console.error('[export/excel] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
