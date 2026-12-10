import {
  CalendarClock,
  Clock,
  LayoutGrid,
  ShieldCheck,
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
  {
    label: 'Attendance',
    to: '/admin/attendance',
    icon: CalendarClock,
  },
  {
    label: 'Schedules',
    to: '/admin/schedules',
    icon: Clock,
  },
  {
    label: 'Audit Log',
    to: '/admin/audit-logs',
    icon: ShieldCheck,
  },
]
