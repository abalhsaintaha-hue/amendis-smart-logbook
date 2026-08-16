import { cn } from '@/lib/utils'

export function AmendisLogo({ className, variant = 'full' }: { className?: string; variant?: 'full' | 'mark' }) {
  if (variant === 'mark') {
    return <img src="/amendis-mark.svg" alt="Amendis" className={cn('h-10 w-10', className)} />
  }
  return <img src="/amendis-logo.svg" alt="Amendis Smart Logbook" className={cn('h-12 w-auto', className)} />
}
