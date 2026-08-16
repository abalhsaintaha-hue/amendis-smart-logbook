'use client'

import { useState } from 'react'
import { User as UserIcon, Database, Server, ShieldCheck, Building2, Boxes, Wrench, Tag, Lock, Eye, EyeOff, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RoleBadge } from '@/components/amendis/badges'
import { PasswordStrength, passwordStrength } from '@/components/amendis/password-strength'
import { api, type ReferenceData, type User } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/60 py-3 last:border-0 last:pb-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground text-right">{value}</span>
    </div>
  )
}

function CountRow({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Building2 }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
      <span
        className="flex size-9 items-center justify-center rounded-md"
        style={{ backgroundColor: '#1f2429' }}
      >
        <Icon className="size-4 text-white" />
      </span>
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-lg font-extrabold tracking-tight text-foreground">{value}</p>
      </div>
    </div>
  )
}

export default function SettingsView({ reference, user }: { reference: ReferenceData | null; user: User }) {
  const ref = reference
  const usersCount = ref?.users?.length ?? 0
  const substationsCount = ref?.substations?.length ?? 0
  const equipmentsCount = ref?.equipments?.length ?? 0
  const typesCount = ref?.types?.length ?? 0

  // Change password state
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const strength = passwordStrength(newPassword)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (changingPassword) return
    const errs: Record<string, string> = {}
    if (!currentPassword) errs.current = 'Ce champ est obligatoire.'
    if (!newPassword) errs.new = 'Ce champ est obligatoire.'
    else if (newPassword.length < 8) errs.new = 'Le mot de passe doit contenir au moins 8 caractères.'
    else if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword))
      errs.new = 'Le mot de passe doit contenir une majuscule, une minuscule et un chiffre.'
    if (!confirmPassword) errs.confirm = 'Ce champ est obligatoire.'
    else if (newPassword !== confirmPassword) errs.confirm = 'Les mots de passe ne correspondent pas.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setChangingPassword(true)
    try {
      const result = await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      toast.success('Mot de passe modifié avec succès.', { description: result.message })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setErrors({})
    } catch (err) {
      const msg = (err as Error).message
      toast.error('Échec du changement de mot de passe.', { description: msg })
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Account info */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: AMENDIS }}
            >
              <UserIcon className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Informations du compte</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-x-10 gap-y-0 md:grid-cols-2">
            <div>
              <Row label="Nom complet" value={user.full_name} />
              <Row label="Identifiant de connexion" value={<span className="font-mono text-xs">{user.login_id ?? user.username}</span>} />
            </div>
            <div>
              <Row
                label="Rôle"
                value={<RoleBadge role={user.role} />}
              />
              <Row label="Compte créé le" value={formatDate(user.created_at)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: AMENDIS }}
            >
              <KeyRound className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Changer le mot de passe</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Current password */}
              <div className="grid gap-1.5">
                <Label htmlFor="current-pwd" className="text-sm font-semibold">Mot de passe actuel</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="current-pwd"
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className={cn('pl-10 pr-10', errors.current && 'border-destructive')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((s) => !s)}
                    aria-label={showCurrent ? 'Masquer' : 'Afficher'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.current && <p className="text-xs font-medium text-destructive">{errors.current}</p>}
              </div>

              {/* New password */}
              <div className="grid gap-1.5">
                <Label htmlFor="new-pwd" className="text-sm font-semibold">Nouveau mot de passe</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="new-pwd"
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className={cn('pl-10 pr-10', errors.new && 'border-destructive')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((s) => !s)}
                    aria-label={showNew ? 'Masquer' : 'Afficher'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.new && <p className="text-xs font-medium text-destructive">{errors.new}</p>}
              </div>

              {/* Confirm password */}
              <div className="grid gap-1.5">
                <Label htmlFor="confirm-pwd" className="text-sm font-semibold">Confirmer</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="confirm-pwd"
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className={cn('pl-10 pr-10', errors.confirm && 'border-destructive')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    aria-label={showConfirm ? 'Masquer' : 'Afficher'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.confirm && <p className="text-xs font-medium text-destructive">{errors.confirm}</p>}
              </div>
            </div>

            {/* Password strength */}
            {newPassword && (
              <div className="grid gap-1.5">
                <PasswordStrength password={newPassword} />
                <p className="text-xs text-muted-foreground">
                  Minimum 8 caractères, une majuscule, une minuscule et un chiffre.
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={changingPassword}
                className="gap-2 font-semibold shadow-sm transition-all hover:shadow-md active:scale-[0.98] disabled:opacity-70"
                style={{ backgroundColor: AMENDIS, color: '#fff' }}
              >
                {changingPassword ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Modification...
                  </>
                ) : (
                  <>
                    <KeyRound className="size-4" />
                    Changer le mot de passe
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Reference data */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: '#1f2429' }}
            >
              <Database className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Données de référence</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CountRow label="Utilisateurs" value={usersCount} icon={UserIcon} />
            <CountRow label="Postes" value={substationsCount} icon={Building2} />
            <CountRow label="Équipements" value={equipmentsCount} icon={Boxes} />
            <CountRow label="Types d'intervention" value={typesCount} icon={Wrench} />
          </div>
        </CardContent>
      </Card>

      {/* System */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-md"
              style={{ backgroundColor: '#1f2429' }}
            >
              <Server className="size-4 text-white" />
            </span>
            <CardTitle className="text-lg font-bold tracking-tight">Système</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Row
            label="Application"
            value={
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" style={{ color: '#15803d' }} />
                Amendis Smart Logbook
              </span>
            }
          />
          <Row
            label="Version"
            value={<span className="inline-flex items-center gap-1.5"><Tag className="size-3.5 text-muted-foreground" />1.0.0</span>}
          />
          <Row label="Base de données" value="SQLite" />
          <Row
            label="Mode"
            value={
              <span
                className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: '#fef3c7', color: '#92400e' }}
              >
                Démo
              </span>
            }
          />
        </CardContent>
      </Card>
    </div>
  )
}
