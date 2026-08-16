'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api, type ReferenceData, type User } from '@/lib/api-client'
import { RichTextEditor } from '@/components/journal/rich-text-editor'
import { Save, ArrowLeft, Lock } from 'lucide-react'
import { toast } from 'sonner'

export function JournalForm({
  reference,
  user,
  editingId,
  onDone,
  onError,
}: {
  reference: ReferenceData
  user: User
  editingId?: string | null
  onDone: () => void
  onError: (msg: string) => void
}) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [time, setTime] = useState(() => {
    const now = new Date()
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  })
  const [substationId, setSubstationId] = useState(reference.substations[0]?.id || '')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (!title.trim()) {
      onError('Le titre est obligatoire.')
      return
    }
    if (!substationId) {
      onError('Le poste est obligatoire.')
      return
    }
    if (!content || content === '<p></p>') {
      onError('Le contenu est obligatoire.')
      return
    }
    setSaving(true)
    try {
      if (editingId) {
        await api.updatePostLog(editingId, {
          title: title.trim(),
          date,
          time,
          substation_id: substationId,
          content,
        })
        toast.success('Note mise à jour avec succès.')
      } else {
        await api.createPostLog({
          title: title.trim(),
          date,
          time,
          operator_id: user.id,
          substation_id: substationId,
          content,
        })
        toast.success('Note enregistrée avec succès.')
      }
      onDone()
    } catch (err) {
      const msg = (err as Error).message
      console.error('[JournalForm] Save error:', msg)
      onError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-4">
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-bold tracking-tight">
              {editingId ? 'Modifier la note' : 'Nouvelle note du journal de poste'}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={onDone} className="gap-2">
              <ArrowLeft className="size-4" />
              Retour
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="grid gap-5">
            {/* Title */}
            <div className="grid gap-1.5">
              <Label htmlFor="journal-title">Titre / Objet</Label>
              <Input
                id="journal-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Visite de l'équipe maintenance"
                className="text-sm"
              />
            </div>

            {/* Date, Time, Operator (read-only), Substation */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="grid gap-1.5">
                <Label htmlFor="journal-date">Date</Label>
                <Input
                  id="journal-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="journal-time">Heure</Label>
                <Input
                  id="journal-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Opérateur</Label>
                <div className="relative">
                  <Input
                    value={user.full_name}
                    disabled
                    readOnly
                    className="bg-muted/50 pr-9 cursor-not-allowed"
                    title="Opérateur automatiquement associé à votre compte"
                  />
                  <Lock
                    className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/60"
                    aria-hidden
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label>Poste</Label>
                <Select value={substationId} onValueChange={setSubstationId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    {reference.substations
                      .filter(s => s.is_active)
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Rich text editor */}
            <div className="grid gap-1.5">
              <Label>Contenu</Label>
              <RichTextEditor content={content} onChange={setContent} />
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={onDone}>
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="gap-2 font-semibold shadow-sm transition-all hover:shadow-md"
                style={{ backgroundColor: '#c8202f', color: '#fff' }}
              >
                {saving ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save className="size-4" />
                    Enregistrer le journal
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
