import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { auditApi } from '@/lib/api/endpoints/audit'
import { formatManilaDateTime } from '@/lib/date/manila'

function formatSubjectType(subjectType: string): string {
  const parts = subjectType.split('\\')
  return parts[parts.length - 1] || subjectType
}

function summarizeValues(values: Record<string, unknown> | null): string {
  if (!values || Object.keys(values).length === 0) return '—'
  return Object.entries(values)
    .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    .join(', ')
}

export function AuditLogsPage() {
  const [action, setAction] = useState('')
  const [userId, setUserId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const auditQuery = useQuery({
    queryKey: ['admin', 'audit-logs', { action, userId, fromDate, toDate, page }],
    queryFn: () =>
      auditApi.list({
        action: action || undefined,
        user_id: userId ? Number(userId) : undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        per_page: 20,
      }),
  })

  const logs = auditQuery.data?.data ?? []
  const meta = auditQuery.data?.meta
  const actions = auditQuery.data?.filters?.actions ?? []
  const admins = auditQuery.data?.filters?.admins ?? []
  const hasFilters = Boolean(action || userId || fromDate || toDate)

  const clearFilters = () => {
    setAction('')
    setUserId('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Append-only record of all administrative actions. Entries are read-only and cannot be modified or deleted."
      />

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Activity Trail</CardTitle>
              <CardDescription>
                Filter by action, administrator, or Asia/Manila date range.
              </CardDescription>
            </div>
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="cursor-pointer"
              >
                Clear Filters
              </Button>
            )}
          </div>

          {/* Read-only filter bar */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="audit-action-filter"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Action
              </label>
              <select
                id="audit-action-filter"
                value={action}
                onChange={(e) => {
                  setAction(e.target.value)
                  setPage(1)
                }}
                className="w-full cursor-pointer rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                <option value="">All actions</option>
                {actions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="audit-admin-filter"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Administrator
              </label>
              <select
                id="audit-admin-filter"
                value={userId}
                onChange={(e) => {
                  setUserId(e.target.value)
                  setPage(1)
                }}
                className="w-full cursor-pointer rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                <option value="">All admins</option>
                {admins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="audit-from-date"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                From Date
              </label>
              <input
                id="audit-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                }}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="audit-to-date"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                To Date
              </label>
              <input
                id="audit-to-date"
                type="date"
                min={fromDate || undefined}
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                }}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {auditQuery.isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading audit logs...</p>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No audit records found"
              description="Administrative actions will appear here automatically."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold text-muted-foreground uppercase">
                    <th className="py-3 pr-4">Timestamp (Manila)</th>
                    <th className="py-3 pr-4">Admin</th>
                    <th className="py-3 pr-4">Action</th>
                    <th className="py-3 pr-4">Subject</th>
                    <th className="py-3 pr-4">Changes</th>
                    <th className="py-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((entry) => (
                    <tr key={entry.id} className="align-top hover:bg-muted/30">
                      <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted-foreground">
                        {formatManilaDateTime(entry.created_at)}
                      </td>
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {entry.actor?.name ?? 'System'}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant="secondary"
                          className="font-mono text-xs"
                        >
                          {entry.action}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted-foreground">
                        {formatSubjectType(entry.subject_type)} #{entry.subject_id}
                      </td>
                      <td className="max-w-xs py-3 pr-4 text-xs text-muted-foreground">
                        {entry.old_values && (
                          <div className="truncate" title={summarizeValues(entry.old_values)}>
                            <span className="font-semibold text-foreground">From:</span>{' '}
                            {summarizeValues(entry.old_values)}
                          </div>
                        )}
                        {entry.new_values && (
                          <div className="truncate" title={summarizeValues(entry.new_values)}>
                            <span className="font-semibold text-foreground">To:</span>{' '}
                            {summarizeValues(entry.new_values)}
                          </div>
                        )}
                        {!entry.old_values && !entry.new_values && '—'}
                      </td>
                      <td className="max-w-xs py-3 text-xs text-muted-foreground">
                        {entry.reason ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.last_page > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-sm">
              <span className="text-muted-foreground">
                Page {meta.current_page} of {meta.last_page} ({meta.total} records)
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
    </div>
  )
}
