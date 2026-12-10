import { apiClient } from '@/lib/api/client'
import type { PaginatedResponse, ResourceEnvelope } from '@/types/api'
import type {
  AttendanceArrangement,
  CreateArrangementPayload,
  ListArrangementsParams,
} from '@/types/schedule'

function buildQuery(params: ListArrangementsParams): string {
  const searchParams = new URLSearchParams()
  if (params.intern_profile_id) searchParams.set('intern_profile_id', String(params.intern_profile_id))
  if (params.from) searchParams.set('from', params.from)
  if (params.to) searchParams.set('to', params.to)
  if (params.page && params.page > 1) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const arrangementsApi = {
  list: (params: ListArrangementsParams = {}) =>
    apiClient.get<PaginatedResponse<AttendanceArrangement>>(
      `/admin/arrangements${buildQuery(params)}`,
    ),

  set: async (payload: CreateArrangementPayload): Promise<AttendanceArrangement[]> => {
    const response = await apiClient.post<ResourceEnvelope<AttendanceArrangement[]>>(
      '/admin/arrangements',
      payload,
    )
    return response.data
  },
}
