import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/api-auth'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

export const runtime = 'nodejs'

// GET /api/post-logs/export?ids=id1,id2 — Export post logs to PDF
export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return NextResponse.json({ detail: 'Non autorisé.' }, { status: 401 })

  const url = new URL(req.url)
  const ids = url.searchParams.get('ids')?.split(',').filter(Boolean) || []

  const where = ids.length > 0 ? { id: { in: ids } } : {}

  try {
  const logs = await db.postLog.findMany({
    where,
    include: {
      operator: { select: { fullName: true } },
      substation: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const AMENDIS_RED = rgb(0.78, 0.13, 0.18)
  const CHARCOAL = rgb(0.12, 0.14, 0.16)

  for (const log of logs) {
    let page = pdfDoc.addPage([595, 842])
    const { width, height } = page.getSize()
    let y = height - 50

    // Header with Amendis branding
    page.drawText('AMENDIS', { x: 50, y, size: 18, font: fontBold, color: AMENDIS_RED })
    page.drawText('Smart Logbook', { x: 50 + fontBold.widthOfTextAtSize('AMENDIS', 18) + 8, y, size: 12, font, color: CHARCOAL })
    y -= 5
    page.drawLine({ start: { x: 50, y }, end: { x: width - 50, y }, thickness: 1, color: AMENDIS_RED })
    y -= 25

    // Title
    page.drawText('Journal de poste', { x: 50, y, size: 14, font: fontBold, color: CHARCOAL })
    y -= 25

    // Metadata
    const meta = [
      ['Titre', log.title],
      ['Date', log.date],
      ['Heure', log.time],
      ['Opérateur', log.operator.fullName],
      ['Poste', log.substation.name],
    ]
    for (const [label, value] of meta) {
      page.drawText(`${label} :`, { x: 50, y, size: 10, font: fontBold, color: CHARCOAL })
      page.drawText(value, { x: 130, y, size: 10, font, color: CHARCOAL })
      y -= 16
    }
    y -= 10
    page.drawLine({ start: { x: 50, y }, end: { x: width - 50, y }, thickness: 0.5, color: rgb(0.85, 0.85, 0.85) })
    y -= 15

    // Content - strip HTML tags for PDF
    const plainContent = log.content
      .replace(/<h[1-6][^>]*>/gi, '\n### ')
      .replace(/<\/h[1-6]>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<p[^>]*>/gi, '\n')
      .replace(/<\/p>/gi, '')
      .replace(/<li[^>]*>/gi, '\n  - ')
      .replace(/<\/li>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .trim()

    const lines = plainContent.split('\n')
    const maxWidth = width - 100
    const lineHeight = 13

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) { y -= 6; continue }

      // Word wrap
      const words = trimmed.split(' ')
      let currentLine = ''
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word
        if (font.widthOfTextAtSize(testLine, 9.5) > maxWidth) {
          if (currentLine) {
            if (y < 60) {
              page = pdfDoc.addPage([595, 842])
              y = height - 50
            }
            page.drawText(currentLine, { x: 50, y, size: 9.5, font, color: CHARCOAL })
            y -= lineHeight
          }
          currentLine = word
        } else {
          currentLine = testLine
        }
      }
      if (currentLine) {
        if (y < 60) {
          page = pdfDoc.addPage([595, 842])
          y = height - 50
        }
        page.drawText(currentLine, { x: 50, y, size: 9.5, font, color: CHARCOAL })
        y -= lineHeight
      }
    }

    // Footer
    const footerY = 30
    page.drawLine({ start: { x: 50, y: footerY + 10 }, end: { x: width - 50, y: footerY + 10 }, thickness: 0.5, color: rgb(0.85, 0.85, 0.85) })
    page.drawText(`Généré le ${new Date().toLocaleDateString('fr-FR')} — Amendis Smart Logbook`, { x: 50, y: footerY, size: 8, font, color: rgb(0.5, 0.5, 0.5) })
  }

  const pdfBytes = await pdfDoc.save()
  return new NextResponse(pdfBytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Journal_Poste_Amendis.pdf"',
    },
  })
  } catch (err) {
    console.error('[post-logs/export] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
