'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, X, FileText, ArrowRight, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { StatusBadge, PriorityBadge } from '@/components/amendis/badges'
import { api, type Intervention } from '@/lib/api-client'
import { cn } from '@/lib/utils'

const AMENDIS = '#c8202f'

export function GlobalSearch({ onNavigate }: { onNavigate: (view: 'history') => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Intervention[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const data = await api.interventions(`?search=${encodeURIComponent(q.trim())}&page_size=8`)
      setResults(data.items)
      setHighlightedIndex(-1)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleInputChange = (value: string) => {
    setQuery(value)
    setOpen(true)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(value), 300)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault()
      const item = results[highlightedIndex]
      if (item) {
        setOpen(false)
        onNavigate('history')
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const hasQuery = query.trim().length >= 2

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => hasQuery && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Rechercher une intervention..."
          className="h-9 w-[280px] pl-10 pr-8 text-sm"
          aria-label="Recherche globale"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('')
              setResults([])
              setOpen(false)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Effacer la recherche"
          >
            <X className="size-3.5" />
          </button>
        )}
        {loading && (
          <Loader2 className="absolute right-8 top-1/2 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Dropdown results */}
      {open && hasQuery && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 animate-scale-in overflow-hidden rounded-lg border border-border bg-card shadow-xl shadow-black/10">
          {results.length === 0 ? (
            <div className="flex flex-col items-center gap-1 py-6 text-center">
              <Search className="size-5 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Aucun résultat pour "{query}"</p>
              <button
                onClick={() => {
                  setOpen(false)
                  onNavigate('history')
                }}
                className="mt-1 text-xs font-semibold hover:underline"
                style={{ color: AMENDIS }}
              >
                Voir toutes les interventions →
              </button>
            </div>
          ) : (
            <>
              <div className="border-b border-border px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {results.length} résultat{results.length > 1 ? 's' : ''} trouvé{results.length > 1 ? 's' : ''}
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                {results.map((item, i) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setOpen(false)
                      onNavigate('history')
                    }}
                    onMouseEnter={() => setHighlightedIndex(i)}
                    className={cn(
                      'flex w-full items-start gap-3 border-b border-border/50 px-3 py-2.5 text-left transition-colors last:border-0',
                      i === highlightedIndex ? 'bg-accent' : 'hover:bg-accent/50',
                    )}
                  >
                    <div
                      className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md"
                      style={{ backgroundColor: `${AMENDIS}15` }}
                    >
                      <FileText className="size-4" style={{ color: AMENDIS }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">{item.intervention_reference}</span>
                        <span className="text-xs text-muted-foreground">{item.date}</span>
                      </div>
                      <p className="mt-0.5 truncate text-sm text-foreground">{item.operator.full_name} · {item.substation.name}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <PriorityBadge priority={item.priority} />
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                    <ArrowRight className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
              <div className="border-t border-border bg-muted/30 px-3 py-2">
                <button
                  onClick={() => {
                    setOpen(false)
                    onNavigate('history')
                  }}
                  className="flex w-full items-center justify-center gap-1 text-xs font-semibold hover:underline"
                  style={{ color: AMENDIS }}
                >
                  Voir toutes les interventions
                  <ArrowRight className="size-3" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
