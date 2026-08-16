import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/api-auth'
import { buildInterventionWhere, fetchInterventions } from '@/lib/interventions'
import { STATUS_LABELS } from '@/lib/reference-data'
import { logActivity } from '@/lib/activity'
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib'

export const runtime = 'nodejs'

const CHARCOAL = rgb(0.122, 0.141, 0.161)
const AMENDIS = rgb(0.784, 0.125, 0.184)
const GRAY = rgb(0.42, 0.45, 0.47)
const LIGHT_GRAY = rgb(0.93, 0.94, 0.95)
const WHITE = rgb(1, 1, 1)
const BORDER = rgb(0.89, 0.90, 0.92)

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  const url = new URL(req.url)
  const date_from = url.searchParams.get('date_from') || undefined
  const date_to = url.searchParams.get('date_to') || undefined
  const idsParam = url.searchParams.get('ids')

  const where = buildInterventionWhere({ date_from, date_to })
  if (idsParam) {
    const ids = idsParam.split(',').filter(Boolean)
    if (ids.length > 0) {
      // @ts-ignore
      where.id = { in: ids }
    }
  }

  try {
  const items = await fetchInterventions(where)

  const pdfDoc = await PDFDocument.create()
  pdfDoc.setTitle('Rapport_Interventions_Amendis')
  pdfDoc.setAuthor('Amendis Smart Logbook')
  pdfDoc.setCreator('Amendis Smart Logbook')
  pdfDoc.setProducer('Amendis Smart Logbook')

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique)

  const pageWidth = 595.28 // A4
  const pageHeight = 841.89
  const margin = 40
  const contentWidth = pageWidth - margin * 2

  let page = pdfDoc.addPage([pageWidth, pageHeight])
  let y = pageHeight - margin

  function drawHeader() {
    // Brand bar
    page.drawRectangle({
      x: 0, y: pageHeight - 8, width: pageWidth, height: 8,
      color: AMENDIS,
    })

    // Title
    page.drawText('Amendis Smart Logbook', {
      x: margin, y: pageHeight - 38, size: 20, font: fontBold, color: CHARCOAL,
    })
    page.drawText('Gestion numerique des interventions', {
      x: margin, y: pageHeight - 54, size: 10, font: fontOblique, color: AMENDIS,
    })

    // Meta info
    page.drawText(`Genere par : ${user.fullName}`, {
      x: margin, y: pageHeight - 74, size: 9, font: font, color: GRAY,
    })
    const dateStr = new Date().toLocaleString('fr-FR')
    page.drawText(`Date d'edition : ${dateStr}`, {
      x: margin, y: pageHeight - 86, size: 9, font: font, color: GRAY,
    })
    page.drawText(`Total interventions : ${items.length}`, {
      x: margin, y: pageHeight - 98, size: 9, font: font, color: GRAY,
    })

    // Separator
    page.drawRectangle({
      x: margin, y: pageHeight - 108, width: contentWidth, height: 1, color: AMENDIS,
    })

    y = pageHeight - 128
  }

  function ensureSpace(needed: number) {
    if (y - needed < margin + 30) {
      // Footer
      page.drawText(`Page ${pdfDoc.getPageCount()}`, {
        x: pageWidth - margin - 40, y: 20, size: 8, font: font, color: GRAY,
      })
      page.drawText('Amendis Smart Logbook - Document confidentiel', {
        x: margin, y: 20, size: 8, font: font, color: GRAY,
      })
      page = pdfDoc.addPage([pageWidth, pageHeight])
      y = pageHeight - margin
      drawHeader()
    }
  }

  drawHeader()

  for (const item of items) {
    ensureSpace(70)

    // Reference bar
    page.drawRectangle({
      x: margin, y: y - 14, width: 4, height: 14, color: AMENDIS,
    })
    page.drawText(item.interventionReference, {
      x: margin + 10, y: y - 12, size: 10, font: fontBold, color: CHARCOAL,
    })
    page.drawText(item.date.toISOString().slice(0, 10), {
      x: margin + 130, y: y - 12, size: 9, font: font, color: GRAY,
    })
    page.drawText(item.operator.fullName, {
      x: margin + 200, y: y - 12, size: 9, font: font, color: GRAY,
    })
    page.drawText(item.substation.name, {
      x: margin + 330, y: y - 12, size: 9, font: font, color: GRAY,
    })
    page.drawText(item.endTime ? `${item.startTime}-${item.endTime}` : 'En cours', {
      x: margin + 440, y: y - 12, size: 9, font: font, color: AMENDIS,
    })

    y -= 20

    // Description
    const desc = (item.description || '').slice(0, 95)
    page.drawText(desc, {
      x: margin, y: y, size: 8.5, font: fontOblique, color: CHARCOAL,
    })
    y -= 14

    // Status + priority badges
    const statusLabel = STATUS_LABELS[item.status] || item.status
    page.drawText(`Statut : ${statusLabel}    Priorite : ${item.priority}    Type : ${item.customInterventionType || item.type}`, {
      x: margin, y: y, size: 8, font: font, color: GRAY,
    })

    y -= 16
    // Separator
    page.drawRectangle({
      x: margin, y: y, width: contentWidth, height: 0.5, color: BORDER,
    })
    y -= 10
  }

  // Final footer
  page.drawText(`Page ${pdfDoc.getPageCount()}`, {
    x: pageWidth - margin - 40, y: 20, size: 8, font: font, color: GRAY,
  })
  page.drawText('Amendis Smart Logbook - Document confidentiel', {
    x: margin, y: 20, size: 8, font: font, color: GRAY,
  })

  const pdfBytes = await pdfDoc.save()

  await logActivity({
    userId: user.id,
    action: 'EXPORT',
    entityType: 'export',
    description: `Export PDF généré (${items.length} interventions)`,
    metadata: { format: 'pdf', count: items.length, filename: 'Rapport_Interventions_Amendis.pdf' },
  })

  return new Response(pdfBytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Rapport_Interventions_Amendis.pdf"',
    },
  })
  } catch (err) {
    console.error('[export/pdf] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
