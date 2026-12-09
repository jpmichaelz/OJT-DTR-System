import { apiClient } from '@/lib/api/client'
import type {
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  User,
} from '@/types/auth'

interface ResourceEnvelope<T> {
  data: T
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<RegisterResponse>('/auth/register', payload),

  login: (payload: LoginPayload) =>
    apiClient.post<LoginResponse>('/auth/login', payload),

  logout: () => apiClient.post<{ message: string }>('/auth/logout'),

  me: async (): Promise<User> => {
    const response = await apiClient.get<ResourceEnvelope<User>>('/auth/me')
    return response.data
  },
}
