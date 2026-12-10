import type { AccountStatus, OjtStatus } from '@/types/auth'

export interface ListRegistrationsParams {
  status?: AccountStatus
  page?: number
  per_page?: number
}

export interface ListInternsParams {
  search?: string
  account_status?: Extract<AccountStatus, 'active' | 'disabled'>
  ojt_status?: OjtStatus
  page?: number
  per_page?: number
}

export interface UpdateInternPayload {
  last_name?: string
  first_name?: string
  middle_name?: string | null
  school?: string
  course?: string
  contact_number?: string | null
  required_hours?: number
  start_date?: string
  expected_end_date?: string | null
  reason?: string | null
}

export interface UpdateInternStatusPayload {
  account_status: Extract<AccountStatus, 'active' | 'disabled'>
  reason?: string | null
}
