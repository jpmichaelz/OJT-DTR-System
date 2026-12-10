import { useQuery } from '@tanstack/react-query'
import { CalendarClock, CalendarRange, CheckCircle2, X } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrangementDialog } from '@/features/admin/attendance/ArrangementDialog'
import { arrangementsApi } from '@/lib/api/endpoints/arrangements'
import { formatManilaDate, formatManilaDateTime } from '@/lib/date/manila'
import type { AttendanceArrangementType } from '@/types/schedule'

const ARRANGEMENT_BADGE: Record<
  AttendanceArrangementType,
  { label: string; className: string }
> = {
  full_day: {
    label: 'Full Day',
    className: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
  },
  morning_only: {
    label: 'Morning Only',
    className: 'bg-amber-100 text-amber-800 hover:bg-amber-100',
  },
  afternoon_only: {
    label: 'Afternoon Only',
    className: 'bg-purple-100 text-purple-800 hover:bg-purple-100',
  },
}

export function AttendancePage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState<string | null>(null)

  const arrangementsQuery = useQuery({
    queryKey: ['admin', 'arrangements', { fromDate, toDate, page }],
    queryFn: () =>
      arrangementsApi.list({
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        per_page: 15,
      }),
  })

  const arrangements = arrangementsQuery.data?.data ?? []
  const meta = arrangementsQuery.data?.meta

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Manage half-day and special duty schedules for individual interns or by school."
        actions={
          <Button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <CalendarRange className="size-4" />
            Set Half-Day / Special Duty
          </Button>
        }
      />

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer rounded p-1 text-emerald-700 hover:bg-emerald-100"
            aria-label="Dismiss notice"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Half-Day &amp; Special Duty Schedules</CardTitle>
              <CardDescription>
                All interns follow a Full Day schedule unless a special duty is set below.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label="Filter from date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                }}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <input
                type="date"
                aria-label="Filter to date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                }}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
              />
              {(fromDate || toDate) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFromDate('')
                    setToDate('')
                    setPage(1)
                  }}
                  className="cursor-pointer"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {arrangementsQuery.isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Loading arrangements...
            </p>
          ) : arrangements.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No special duty schedules yet"
              description="Use Set Half-Day / Special Duty to assign Morning Only, Afternoon Only, or Full Day schedules."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold text-muted-foreground uppercase">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Intern</th>
                    <th className="py-3 pr-4">Duty Session</th>
                    <th className="py-3 pr-4">Reason</th>
                    <th className="py-3">Set By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {arrangements.map((row) => {
                    const badge = ARRANGEMENT_BADGE[row.arrangement]
                    return (
                      <tr key={row.id} className="hover:bg-muted/30">
                        <td className="py-3 pr-4 font-medium text-foreground">
                          {formatManilaDate(row.work_date)}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-foreground">
                            {row.intern?.full_name ?? `Intern #${row.intern_profile_id}`}
                          </div>
                          {row.intern?.intern_code && (
                            <div className="text-xs text-muted-foreground">
                              {row.intern.intern_code}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge className={badge.className}>{badge.label}</Badge>
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground">{row.reason ?? '—'}</td>
                        <td className="py-3 text-xs text-muted-foreground">
                          <div>{row.setter?.name ?? 'Admin'}</div>
                          <div>{formatManilaDateTime(row.updated_at)}</div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.last_page > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-sm">
              <span className="text-muted-foreground">
                Page {meta.current_page} of {meta.last_page} ({meta.total} entries)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer disabled:cursor-not-allowed"
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.last_page}
                  onClick={() => setPage((p) => p + 1)}
                  className="cursor-pointer disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ArrangementDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={(count) =>
          setNotice(
            `Saved duty schedule for ${count} ${count === 1 ? 'entry' : 'entries'}.`,
          )
        }
      />
    </div>
  )
}
