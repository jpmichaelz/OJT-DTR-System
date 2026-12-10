import { apiClient } from '@/lib/api/client'
import type { AuditLogsResponse, ListAuditLogsParams } from '@/types/audit'

function buildQuery(params: ListAuditLogsParams): string {
  const searchParams = new URLSearchParams()
  if (params.action) searchParams.set('action', params.action)
  if (params.user_id) searchParams.set('user_id', String(params.user_id))
  if (params.from) searchParams.set('from', params.from)
  if (params.to) searchParams.set('to', params.to)
  if (params.page && params.page > 1) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const auditApi = {
  list: (params: ListAuditLogsParams = {}) =>
    apiClient.get<AuditLogsResponse>(`/admin/audit-logs${buildQuery(params)}`),
}
