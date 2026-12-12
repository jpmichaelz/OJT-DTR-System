import { apiClient } from '@/lib/api/client'
import type { ResourceEnvelope } from '@/types/api'
import type { IdCardData, QrCodeRecord, QrMutationPayload } from '@/types/qr'

export const qrApi = {
  getAdminIdCard: async (internId: number): Promise<IdCardData> => {
    const response = await apiClient.get<ResourceEnvelope<IdCardData>>(
      `/admin/interns/${internId}/id-card`,
    )
    return response.data
  },

  replaceQr: async (internId: number, payload: QrMutationPayload): Promise<QrCodeRecord> => {
    const response = await apiClient.post<ResourceEnvelope<QrCodeRecord>>(
      `/admin/interns/${internId}/qr/replace`,
      payload,
    )
    return response.data
  },

  revokeQr: async (internId: number, payload: QrMutationPayload): Promise<QrCodeRecord> => {
    const response = await apiClient.post<ResourceEnvelope<QrCodeRecord>>(
      `/admin/interns/${internId}/qr/revoke`,
      payload,
    )
    return response.data
  },

  getInternOwnQr: async (): Promise<IdCardData> => {
    const response = await apiClient.get<ResourceEnvelope<IdCardData>>('/intern/me/qr')
    return response.data
  },
}
