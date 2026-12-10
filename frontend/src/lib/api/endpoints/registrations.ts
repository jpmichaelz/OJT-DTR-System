import { apiClient } from '@/lib/api/client'
import type { PaginatedResponse, ResourceEnvelope } from '@/types/api'
import type { User } from '@/types/auth'
import type { ListRegistrationsParams } from '@/types/intern'

function buildQuery(params: ListRegistrationsParams): string {
  const searchParams = new URLSearchParams()
  if (params.status) searchParams.set('status', params.status)
  if (params.page && params.page > 1) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const registrationsApi = {
  list: (params: ListRegistrationsParams = {}) =>
    apiClient.get<PaginatedResponse<User>>(`/admin/registrations${buildQuery(params)}`),

  approve: async (userId: number): Promise<User> => {
    const response = await apiClient.post<ResourceEnvelope<User>>(
      `/admin/registrations/${userId}/approve`,
    )
    return response.data
  },

  reject: async (userId: number, reason: string): Promise<User> => {
    const response = await apiClient.post<ResourceEnvelope<User>>(
      `/admin/registrations/${userId}/reject`,
      { reason },
    )
    return response.data
  },
}
