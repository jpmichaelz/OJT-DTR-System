import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/app/providers/AuthProvider'
import { QueryProvider } from '@/app/providers/QueryProvider'
import { appRoutes } from '@/app/router'
import { clearAuthToken, setAuthToken } from '@/lib/api/client'
import type { User } from '@/types/auth'

const adminUser: User = {
  id: 1,
  name: 'DSWD Admin',
  email: 'admin@dswd.gov.ph',
  role: 'admin',
  account_status: 'active',
  created_at: '2026-12-01T08:00:00+08:00',
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderAuditLogsPage() {
  setAuthToken('admin-token')
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: ['/admin/audit-logs'],
  })
  return render(
    <QueryProvider>
      <AuthProvider>
        <RouterProvider router={memoryRouter} />
      </AuthProvider>
    </QueryProvider>,
  )
}

describe('AuditLogsPage', () => {
  beforeEach(() => {
    clearAuthToken()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearAuthToken()
  })

  it('renders read-only audit logs and applies action filter', async () => {
    const user = userEvent.setup()
    const requestedUrls: string[] = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      requestedUrls.push(url)

      if (url.endsWith('/auth/me')) {
        return jsonResponse({ data: adminUser })
      }

      if (url.includes('/admin/audit-logs')) {
        return jsonResponse({
          data: [
            {
              id: 1,
              user_id: 1,
              actor: { id: 1, name: 'DSWD Admin', email: 'admin@dswd.gov.ph' },
              action: 'schedule.created',
              subject_type: 'App\\Models\\WorkSchedule',
              subject_id: 2,
              old_values: null,
              new_values: { name: 'Compressed Week' },
              reason: 'Initial setup',
              ip_address: '127.0.0.1',
              created_at: '2026-12-10T10:00:00+08:00',
            },
          ],
          filters: {
            actions: ['intern.approved', 'schedule.created'],
            admins: [{ id: 1, name: 'DSWD Admin' }],
          },
          meta: { current_page: 1, from: 1, last_page: 1, per_page: 20, to: 1, total: 1 },
        })
      }

      return jsonResponse({ message: 'Not found' }, 404)
    })

    renderAuditLogsPage()

    expect(await screen.findByText('Initial setup')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText(/^Action$/i), 'intern.approved')

    await waitFor(() => {
      expect(requestedUrls.some((u) => u.includes('action=intern.approved'))).toBe(true)
    })
  })
})
