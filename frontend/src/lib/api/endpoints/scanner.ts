import { apiClient } from '@/lib/api/client'
import type { ResourceEnvelope } from '@/types/api'
import type { ScanResult } from '@/types/scanner'

export const scannerApi = {
  scan: async (token: string): Promise<ScanResult> => {
    const response = await apiClient.post<ResourceEnvelope<ScanResult>>(
      '/admin/scanner/scan',
      { token },
    )
    return response.data
  },
}
