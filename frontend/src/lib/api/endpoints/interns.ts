import { apiClient } from '@/lib/api/client'
import type { PaginatedResponse, ResourceEnvelope } from '@/types/api'
import type { User } from '@/types/auth'
import type {
  ListInternsParams,
  UpdateInternPayload,
  UpdateInternStatusPayload,
} from '@/types/intern'

function buildQuery(params: ListInternsParams): string {
  const searchParams = new URLSearchParams()
  if (params.search?.trim()) searchParams.set('search', params.search.trim())
  if (params.account_status) searchParams.set('account_status', params.account_status)
  if (params.ojt_status) searchParams.set('ojt_status', params.ojt_status)
  if (params.page && params.page > 1) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const internsApi = {
  list: (params: ListInternsParams = {}) =>
    apiClient.get<PaginatedResponse<User>>(`/admin/interns${buildQuery(params)}`),

  get: async (internId: number): Promise<User> => {
    const response = await apiClient.get<ResourceEnvelope<User>>(`/admin/interns/${internId}`)
    return response.data
  },

  update: async (internId: number, payload: UpdateInternPayload): Promise<User> => {
    const response = await apiClient.patch<ResourceEnvelope<User>>(
      `/admin/interns/${internId}`,
      payload,
    )
    return response.data
  },

  updateStatus: async (internId: number, payload: UpdateInternStatusPayload): Promise<User> => {
    const response = await apiClient.patch<ResourceEnvelope<User>>(
      `/admin/interns/${internId}/status`,
      payload,
    )
    return response.data
  },
}
