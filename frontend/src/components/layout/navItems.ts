import {
  LayoutGrid,
  UserRoundCheck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/admin',
    icon: LayoutGrid,
    end: true,
  },
  {
    label: 'Registrations',
    to: '/admin/registrations',
    icon: UserRoundCheck,
  },
  {
    label: 'Interns',
    to: '/admin/interns',
    icon: UsersRound,
  },
]
