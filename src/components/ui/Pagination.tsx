import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Admin listelerinde bir sayfada gösterilen satır sayısı. */
export const ADMIN_PAGE_SIZE = 25

export function pageCountOf(total: number, pageSize = ADMIN_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

function clampPage(page: number, total: number, pageSize: number): number {
  return Math.min(Math.max(1, page), pageCountOf(total, pageSize))
}

/** Listenin yalnızca seçili sayfadaki satırlarını döndürür. */
export function pageSlice<T>(rows: readonly T[], page: number, pageSize = ADMIN_PAGE_SIZE): T[] {
  const p = clampPage(page, rows.length, pageSize)
  return rows.slice((p - 1) * pageSize, p * pageSize)
}

export function useAdminPage() {
  return useState(1)
}

function pageNumbers(current: number, count: number): (number | '…')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const set = new Set([1, count, current - 1, current, current + 1].filter((n) => n >= 1 && n <= count))
  const sorted = [...set].sort((a, b) => a - b)
  const out: (number | '…')[] = []
  sorted.forEach((n, i) => {
    if (i > 0 && n - (sorted[i - 1] as number) > 1) out.push('…')
    out.push(n)
  })
  return out
}

type Props = {
  page: number
  total: number
  onPageChange: (page: number) => void
  pageSize?: number
  className?: string
}

/** Sayfa düğmeleri. Tek sayfaya sığan listelerde yalnızca toplam sayıyı gösterir. */
export function Pagination({ page, total, onPageChange, pageSize = ADMIN_PAGE_SIZE, className }: Props) {
  const count = pageCountOf(total, pageSize)
  const current = clampPage(page, total, pageSize)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(total, current * pageSize)
  const go = (p: number) => {
    onPageChange(p)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <div className={cn('mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600', className)}>
      <span>
        {total === 0 ? 'Kayıt yok' : `${from}–${to} arası gösteriliyor, toplam ${total} kayıt`}
      </span>
      {count > 1 ? (
        <nav className="flex items-center gap-1" aria-label="Sayfalar">
          <button
            type="button"
            onClick={() => go(current - 1)}
            disabled={current <= 1}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Önceki
          </button>
          {pageNumbers(current, count).map((n, i) =>
            n === '…' ? (
              <span key={`gap-${i}`} className="px-1 text-slate-400">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => go(n)}
                aria-current={n === current ? 'page' : undefined}
                className={cn(
                  'h-8 min-w-8 rounded-md border px-2 text-xs font-semibold',
                  n === current
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                )}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => go(current + 1)}
            disabled={current >= count}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
          >
            Sonraki
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      ) : null}
    </div>
  )
}
