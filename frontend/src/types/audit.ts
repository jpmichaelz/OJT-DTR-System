import type { PaginatedResponse } from '@/types/api'

export interface AuditLog {
  id: number
  user_id: number | null
  actor?: {
    id: number
    name: string
    email: string
  } | null
  action: string
  subject_type: string
  subject_id: number
  old_values: Record<string, unknown> | null
  new_values: Record<string, unknown> | null
  reason: string | null
  ip_address: string | null
  created_at: string | null
}

export interface AuditLogFiltersMeta {
  actions: string[]
  admins: Array<{
    id: number
    name: string
  }>
}

export interface AuditLogsResponse extends PaginatedResponse<AuditLog> {
  filters: AuditLogFiltersMeta
}

export interface ListAuditLogsParams {
  action?: string
  user_id?: number
  from?: string
  to?: string
  page?: number
  per_page?: number
}
