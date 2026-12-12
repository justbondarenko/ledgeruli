import type { Component } from 'vue'
import {
  ChartColumn,
  CircleHelp,
  ClipboardCheck,
  FileText,
  House,
  Settings,
  Table2,
  Users,
} from '@lucide/vue'

export interface NavLink {
  to: string
  label: string
  icon: Component
  activePaths?: string[]
}

export const homeLink: NavLink = { to: '/', label: 'Home', icon: House }

/**
 * Single source of the navigation set. The sidebar renders it on desktop and
 * the bottom bar renders it on mobile, so they cannot drift apart.
 */
export const navLinks: NavLink[] = [
  homeLink,
  { to: '/ledger', label: 'Ledger', icon: Table2 },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/clients', label: 'Clients', icon: Users },
  {
    to: '/declarations',
    label: 'Declare',
    icon: ClipboardCheck,
    activePaths: ['/declaration-assistant'],
  },
  { to: '/analytics', label: 'Analytics', icon: ChartColumn },
]

export const footerItems: NavLink[] = [
  { to: '/help', label: 'Help', icon: CircleHelp },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function isNavLinkActive(path: string, link: NavLink) {
  return [link.to, ...(link.activePaths ?? [])].some(
    (candidate) => path === candidate || (candidate !== '/' && path.startsWith(`${candidate}/`)),
  )
}
