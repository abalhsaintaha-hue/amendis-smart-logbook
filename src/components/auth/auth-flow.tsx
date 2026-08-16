'use client'

import { useState } from 'react'
import { UserPlus, LogIn, ArrowLeft, CheckCircle2, User, AtSign, ShieldCheck, Zap, Cpu, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AmendisLogo } from '@/components/amendis/logo'
import { PasswordInput } from '@/components/amendis/password-input'
import { PasswordStrength } from '@/components/amendis/password-strength'
import { RoleBadge } from '@/components/amendis/badges'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api, type Role } from '@/lib/api-client'
import { cn } from '@/lib/utils'

type Mode = 'login' | 'register' | 'success'

export function AuthFlow({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [createdLoginId, setCreatedLoginId] = useState('')

  if (mode === 'success' && createdLoginId) {
    return (
      <AuthShell>
        <SuccessCard
          loginId={createdLoginId}
          onLogin={() => {
            setCreatedLoginId('')
            setMode('login')
          }}
        />
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      {mode === 'login' ? (
        <LoginForm
          onAuthenticated={onAuthenticated}
          onRegister={() => setMode('register')}
        />
      ) : (
        <RegisterForm
          onSuccess={(loginId) => {
            setCreatedLoginId(loginId)
            setMode('success')
          }}
          onBack={() => setMode('login')}
        />
      )}
    </AuthShell>
  )
}

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Left visual side */}
      <aside
        className="relative hidden lg:flex lg:w-[48%] xl:w-[52%] flex-col justify-between overflow-hidden p-12 text-white"
        style={{ backgroundColor: '#1f2429' }}
      >
        <div className="industrial-grid absolute inset-0 opacity-60" aria-hidden />
        <div className="industrial-glow absolute inset-0" aria-hidden />

        {/* Brand */}
        <div className="relative z-10 animate-fade-in">
          <img
            src="/assets/amendis-veolia-logo.png"
            alt="Amendis Veolia"
            className="h-16 w-auto object-contain brightness-0 invert"
          />
        </div>

        {/* Hero text */}
        <div className="relative z-10 max-w-lg animate-fade-in-up">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
            style={{ backgroundColor: 'rgba(200,32,47,0.15)', color: '#ff8a93' }}
          >
            <Activity className="size-3.5" /> Infrastructure électrique
          </span>
          <h2 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            Journal numérique fiable pour les interventions terrain.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            Digitalisez le registre des interventions électriques. Traçabilité partagée, rapports automatisés et export Excel/PDF pour les postes et équipements Amendis.
          </p>

          {/* Feature pills */}
          <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
            {[
              { icon: ShieldCheck, label: 'Traçabilité opérateur' },
              { icon: Cpu, label: 'Postes & équipements' },
              { icon: Activity, label: 'KPIs temps réel' },
              { icon: Zap, label: 'Exports Excel & PDF' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <f.icon className="size-4" style={{ color: '#ff8a93' }} />
                <span className="text-white/85">{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center gap-4 text-xs text-white/50">
          <span>© {new Date().getFullYear()} Amendis</span>
          <span className="size-1 rounded-full bg-white/30" />
          <span>Gestion numérique des interventions</span>
        </div>
      </aside>

      {/* Right form side */}
      <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-background to-muted/40 p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-in-up">{children}</div>
      </main>
    </div>
  )
}

function LoginForm({ onAuthenticated, onRegister }: { onAuthenticated: () => void; onRegister: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError('')
    if (!username.trim() || !password) {
      setError('Ce champ est obligatoire.')
      return
    }
    setLoading(true)
    try {
      await api.login(username.trim(), password)
      onAuthenticated()
    } catch (err) {
      setError((err as Error).message || 'Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-7 shadow-xl shadow-black/5 sm:p-9">
      {/* Header */}
      <div className="mb-7 flex flex-col items-center text-center">
        <img
          src="/assets/amendis-veolia-logo.png"
          alt="Amendis Veolia"
          className="h-20 w-auto object-contain"
        />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">Amendis Smart Logbook</h1>
        <p className="mt-1 text-sm text-muted-foreground">Gestion numérique des interventions</p>
      </div>

      {/* Demo credentials hint */}
      <div className="mb-5 rounded-lg border border-dashed border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">Comptes de démonstration</p>
        <p className="mt-1">Chef : <code className="rounded bg-background px-1.5 py-0.5 font-mono">Chef Amendis</code> / <code className="rounded bg-background px-1.5 py-0.5 font-mono">Chef1234</code></p>
        <p className="mt-0.5">Opérateur : <code className="rounded bg-background px-1.5 py-0.5 font-mono">Opérateur Un</code> / <code className="rounded bg-background px-1.5 py-0.5 font-mono">Operateur123</code></p>
      </div>

      {/* Form fields */}
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="login-id">Nom et prénom</Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="login-id"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ex. El Kharraz Ahmed"
              autoComplete="username"
              className="pl-10 transition-all duration-200"
            />
          </div>
        </div>

        <PasswordInput
          label="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
        />

        {error && (
          <div
            role="alert"
            className="animate-fade-in flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-red-500" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="mt-2 h-11 w-full text-sm font-semibold shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98] disabled:opacity-70"
          style={{ backgroundColor: '#c8202f', color: '#fff' }}
        >
          {loading ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Connexion...
            </>
          ) : (
            <>
              <LogIn className="size-4" />
              Se connecter
            </>
          )}
        </Button>
      </div>

      {/* Switch to register */}
      <div className="mt-7 flex flex-col items-center gap-3 border-t border-border pt-6 text-center">
        <p className="text-sm text-muted-foreground">Vous n'avez pas encore de compte ?</p>
        <Button
          type="button"
          variant="outline"
          onClick={onRegister}
          className="h-10 w-full gap-2 border-border bg-background font-semibold text-foreground transition-all duration-200 hover:bg-accent"
        >
          <UserPlus className="size-4" style={{ color: '#c8202f' }} />
          Créer un compte
        </Button>
      </div>
    </form>
  )
}

function RegisterForm({ onSuccess, onBack }: { onSuccess: (loginId: string) => void; onBack: () => void }) {
  const [lastName, setLastName] = useState('')
  const [firstName, setFirstName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<Role>('CHEF')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const loginIdPreview = `${lastName.trim()} ${firstName.trim()}`.replace(/\s+/g, ' ').trim()

  function validate(): boolean {
    const e: Record<string, string> = {}
    if (!lastName.trim()) e.lastName = 'Ce champ est obligatoire.'
    if (!firstName.trim()) e.firstName = 'Ce champ est obligatoire.'
    if (!password) e.password = 'Ce champ est obligatoire.'
    else if (password.length < 8) e.password = 'Le mot de passe doit contenir au moins 8 caractères.'
    else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password))
      e.password = 'Le mot de passe doit contenir une majuscule, une minuscule et un chiffre.'
    if (!confirmPassword) e.confirmPassword = 'Ce champ est obligatoire.'
    else if (password !== confirmPassword) e.confirmPassword = 'Les mots de passe ne correspondent pas.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    if (loading) return
    setServerError('')
    if (!validate()) return
    setLoading(true)
    try {
      const result = await api.register({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        password,
        confirm_password: confirmPassword,
        role,
      })
      onSuccess(result.login_id)
    } catch (err) {
      setServerError((err as Error).message || 'Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-7 shadow-xl shadow-black/5 sm:p-9">
      {/* Header */}
      <div className="mb-6 flex flex-col items-center text-center">
        <img
          src="/assets/amendis-veolia-logo.png"
          alt="Amendis Veolia"
          className="h-20 w-auto object-contain"
        />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">Créer un compte</h1>
        <p className="mt-1 text-sm text-muted-foreground">Rejoignez Amendis Smart Logbook</p>
      </div>

      {/* Login ID preview */}
      {loginIdPreview && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-border bg-muted/50 px-4 py-2.5 animate-fade-in">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <AtSign className="size-3.5" />
            <span>Identifiant généré</span>
          </div>
          <code className="rounded bg-background px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
            {loginIdPreview}
          </code>
        </div>
      )}

      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="reg-lastname">Nom</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="reg-lastname"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex. El Kharraz"
                autoComplete="family-name"
                className={cn('pl-10 transition-all duration-200', errors.lastName && 'border-destructive')}
              />
            </div>
            {errors.lastName && <p className="text-xs font-medium text-destructive">{errors.lastName}</p>}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="reg-firstname">Prénom</Label>
            <Input
              id="reg-firstname"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ex. Ahmed"
              autoComplete="given-name"
              className={cn('transition-all duration-200', errors.firstName && 'border-destructive')}
            />
            {errors.firstName && <p className="text-xs font-medium text-destructive">{errors.firstName}</p>}
          </div>
        </div>

        <div className="grid gap-1.5">
          <PasswordInput
            label="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.password}
          />
          <PasswordStrength password={password} />
          <p className="text-xs text-muted-foreground">
            Minimum 8 caractères, une majuscule, une minuscule et un chiffre.
          </p>
        </div>

        <PasswordInput
          label="Confirmer le mot de passe"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirmPassword}
        />

        <div className="grid gap-1.5">
          <Label>Rôle</Label>
          <Select value={role} onValueChange={(v) => setRole(v as Role)}>
            <SelectTrigger className="h-11 transition-all duration-200">
              <SelectValue placeholder="Veuillez sélectionner un rôle" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CHEF">
                <div className="flex items-center gap-2">
                  <RoleBadge role="CHEF" /> Chef
                </div>
              </SelectItem>
              <SelectItem value="OPERATOR">
                <div className="flex items-center gap-2">
                  <RoleBadge role="OPERATOR" /> Opérateur
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {serverError && (
          <div
            role="alert"
            className="animate-fade-in flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-red-500" />
            <span>{serverError}</span>
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="mt-2 h-11 w-full text-sm font-semibold shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98] disabled:opacity-70"
          style={{ backgroundColor: '#c8202f', color: '#fff' }}
        >
          {loading ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Création...
            </>
          ) : (
            <>
              <UserPlus className="size-4" />
              Créer mon compte
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="h-10 w-full gap-2 font-semibold text-foreground transition-all duration-200 hover:bg-accent"
        >
          <ArrowLeft className="size-4" />
          Retour à la connexion
        </Button>
      </div>
    </form>
  )
}

function SuccessCard({ loginId, onLogin }: { loginId: string; onLogin: () => void }) {
  return (
    <div className="animate-scale-in rounded-2xl border border-border bg-card p-7 text-center shadow-xl shadow-black/5 sm:p-9">
      <div
        className="mx-auto flex size-16 items-center justify-center rounded-full"
        style={{ backgroundColor: 'rgba(21,128,61,0.1)' }}
      >
        <CheckCircle2 className="size-9" style={{ color: '#15803d' }} />
      </div>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground">Compte créé avec succès</h1>
      <p className="mt-2 text-sm text-muted-foreground">Votre compte est maintenant disponible.</p>

      <div className="mt-6 rounded-xl border border-border bg-muted/50 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Votre identifiant de connexion
        </p>
        <p className="mt-2 break-words text-xl font-extrabold tracking-tight" style={{ color: '#c8202f' }}>
          {loginId}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Conservez cet identifiant, il vous sera demandé pour vous connecter.
        </p>
      </div>

      <Button
        onClick={onLogin}
        className="mt-6 h-11 w-full gap-2 text-sm font-semibold shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98]"
        style={{ backgroundColor: '#c8202f', color: '#fff' }}
      >
        <LogIn className="size-4" />
        Se connecter
      </Button>
    </div>
  )
}
