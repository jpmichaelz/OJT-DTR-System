import type { AccountStatus } from '@/types/auth'

export interface ApiErrorPayload {
  message?: string
  errors?: Record<string, string[]>
  account_status?: AccountStatus
}

export class ApiError extends Error {
  readonly status: number
  readonly errors?: Record<string, string[]>
  readonly accountStatus?: AccountStatus

  constructor(status: number, message: string, payload?: ApiErrorPayload) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = payload?.errors
    this.accountStatus = payload?.account_status
  }
}
