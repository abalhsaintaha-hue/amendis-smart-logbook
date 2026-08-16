import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/api-auth'
import { promises as fs } from 'fs'
import path from 'path'
import { db } from '@/lib/db'
import { logActivity } from '@/lib/activity'

export const runtime = 'nodejs'

const BACKUP_DIR = path.join(process.cwd(), 'backups')

async function ensureDir() {
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true })
  } catch {}
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  await ensureDir()
  try {
  const entries = await fs.readdir(BACKUP_DIR)
  const result = []
  for (const name of entries) {
    const full = path.join(BACKUP_DIR, name)
    try {
      const stat = await fs.stat(full)
      if (stat.isFile()) {
        result.push({
          backup_date: stat.mtime.toISOString(),
          backup_name: name,
          size: stat.size,
        })
      }
    } catch {}
  }
  return Response.json(result.sort((a, b) => b.backup_date.localeCompare(a.backup_date)))
  } catch (err) {
    console.error('[backups GET] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user) return Response.json({ detail: 'Non authentifié.' }, { status: 401 })

  await ensureDir()
  const stamp = new Date().toISOString().slice(0, 10)
  const target = path.join(BACKUP_DIR, `backup_amendis_${stamp}.db`)
  const source = path.join(process.cwd(), 'db', 'custom.db')

  try {
  try {
    await fs.copyFile(source, target)
  } catch (e) {
    // fallback: write a JSON snapshot of the data
    const [users, substations, equipments, interventions] = await Promise.all([
      db.user.findMany(),
      db.substation.findMany(),
      db.equipment.findMany(),
      db.intervention.findMany(),
    ])
    await fs.writeFile(
      path.join(BACKUP_DIR, `backup_amendis_${stamp}.json`),
      JSON.stringify({ users, substations, equipments, interventions, exportedAt: new Date().toISOString() }, null, 2),
    )
    const stat = await fs.stat(path.join(BACKUP_DIR, `backup_amendis_${stamp}.json`))
    await logActivity({
      userId: user.id,
      action: 'BACKUP',
      entityType: 'backup',
      description: `Sauvegarde créée : backup_amendis_${stamp}.json`,
      metadata: { filename: `backup_amendis_${stamp}.json`, size: stat.size },
    })
    return Response.json({
      backup_date: stamp,
      backup_name: `backup_amendis_${stamp}.json`,
      size: stat.size,
    })
  }

  const stat = await fs.stat(target)
  await logActivity({
    userId: user.id,
    action: 'BACKUP',
    entityType: 'backup',
    description: `Sauvegarde créée : backup_amendis_${stamp}.db`,
    metadata: { filename: `backup_amendis_${stamp}.db`, size: stat.size },
  })
  return Response.json({
    backup_date: stamp,
    backup_name: `backup_amendis_${stamp}.db`,
    size: stat.size,
  })
  } catch (err) {
    console.error('[backups POST] Error:', err)
    return NextResponse.json({ detail: 'Erreur interne du serveur.' }, { status: 500 })
  }
}
