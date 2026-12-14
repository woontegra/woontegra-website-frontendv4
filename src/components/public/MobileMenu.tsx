import { ArrowRight, ChevronDown, Gift } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { extraSoftwareNavItems, isSoftwareNavItem, SOFTWARE_SHOWCASE_ITEMS } from '@/data/softwareShowcase'
import { SoftwareShowcaseMark } from '@/components/public/SoftwareShowcaseMark'
import type { PublicNavigationMenuItem } from '@/types/navigationMenu'
import { cn } from '@/lib/cn'

type Props = {
  items: PublicNavigationMenuItem[]
  onNavigate?: () => void
}

function linkClass(active: boolean, nested = false) {
  return cn(
    nested
      ? 'block rounded-lg px-4 py-3 pl-8 text-[15px] font-medium'
      : 'block rounded-lg px-4 py-3.5 text-base font-semibold',
    active ? 'text-emerald-700' : nested ? 'text-slate-600 hover:bg-slate-50' : 'text-slate-900 hover:bg-slate-50',
  )
}

function NavLeaf({ item, nested, onNavigate }: { item: PublicNavigationMenuItem; nested?: boolean; onNavigate?: () => void }) {
  const href = item.href?.trim() || '#'
  const external = href.startsWith('http')
  if (external || item.openInNewTab) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass(false, nested)}
        onClick={onNavigate}
      >
        {item.label}
      </a>
    )
  }
  return (
    <Link to={href} className={linkClass(false, nested)} onClick={onNavigate}>
      {item.label}
    </Link>
  )
}

export function MobileMenu({ items, onNavigate }: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <nav className="divide-y divide-slate-100 px-4 py-2 pb-6">
      {items.map((item) => {
        const hasChildren = item.children.length > 0
        const software = isSoftwareNavItem(item)
        if (!hasChildren && !software) {
          return <NavLeaf key={item.id} item={item} onNavigate={onNavigate} />
        }
        const isOpen = expanded[item.id] ?? false
        return (
          <div key={item.id}>
            <button
              type="button"
              className={cn(linkClass(false), 'flex min-h-12 w-full items-center justify-between')}
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
            >
              <span>{item.label}</span>
              <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', isOpen && 'rotate-180')} />
            </button>
            {isOpen ? (
              software ? (
                <div className="space-y-2 pb-3 pt-1">
                  <NavLink
                    to={item.href}
                    className={({ isActive }) => linkClass(isActive, true)}
                    onClick={onNavigate}
                  >
                    Tümünü gör
                  </NavLink>
                  <Link
                    to="/demo"
                    onClick={onNavigate}
                    className="flex min-h-12 items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                      <Gift className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">Ücretsiz Demo</span>
                      <span className="block text-xs text-slate-600">Programlarımızı ücretsiz deneyin</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
                  </Link>
                  {SOFTWARE_SHOWCASE_ITEMS.map((product) => {
                    return (
                      <Link
                        key={product.id}
                        to={product.href}
                        onClick={onNavigate}
                        className="flex min-h-14 items-start gap-3 rounded-lg border border-slate-200 bg-white px-3 py-3"
                      >
                        <span className="mt-0.5">
                          <SoftwareShowcaseMark item={product} size="sm" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900">{product.title}</span>
                          <span className="mt-0.5 block text-xs leading-snug text-slate-500">{product.description}</span>
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            {product.ctaLabel}
                            <ArrowRight className="h-3 w-3" aria-hidden />
                          </span>
                        </span>
                      </Link>
                    )
                  })}
                  {extraSoftwareNavItems(item.children).map((child) => (
                    <NavLeaf key={child.id} item={child} nested onNavigate={onNavigate} />
                  ))}
                </div>
              ) : (
                <div className="space-y-0.5 pb-1">
                  <NavLink
                    to={item.href}
                    className={({ isActive }) => linkClass(isActive, true)}
                    onClick={onNavigate}
                  >
                    Tümünü gör
                  </NavLink>
                  {item.children.map((child) => (
                    <NavLeaf key={child.id} item={child} nested onNavigate={onNavigate} />
                  ))}
                </div>
              )
            ) : null}
          </div>
        )
      })}
    </nav>
  )
}
