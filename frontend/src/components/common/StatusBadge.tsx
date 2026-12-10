import { cn } from '@/lib/utils'
import type { AccountStatus, OjtStatus } from '@/types/auth'

type BadgeStatus = AccountStatus | OjtStatus

const STATUS_STYLES: Record<
  BadgeStatus,
  { label: string; pill: string; dot: string }
> = {
  pending: {
    label: 'Pending',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/80',
    dot: 'bg-amber-500',
  },
  active: {
    label: 'Active',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    dot: 'bg-emerald-600',
  },
  rejected: {
    label: 'Rejected',
    pill: 'bg-rose-50 text-rose-800 border-rose-200/80',
    dot: 'bg-rose-600',
  },
  disabled: {
    label: 'Disabled',
    pill: 'bg-slate-100 text-slate-700 border-slate-200/90',
    dot: 'bg-slate-400',
  },
  ongoing: {
    label: 'Ongoing',
    pill: 'bg-blue-50 text-blue-800 border-blue-200/80',
    dot: 'bg-blue-600',
  },
  completed: {
    label: 'Completed',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    dot: 'bg-emerald-600',
  },
}

interface StatusBadgeProps {
  status: BadgeStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_STYLES[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium leading-4',
        config.pill,
        className,
      )}
    >
      <span className={cn('size-1.5 shrink-0 rounded-full', config.dot)} aria-hidden="true" />
      {config.label}
    </span>
  )
}
