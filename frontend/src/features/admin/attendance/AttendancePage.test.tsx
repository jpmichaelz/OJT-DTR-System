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

const activeIntern: User = {
  id: 22,
  name: 'Juan Dela Cruz',
  email: 'juan@example.com',
  role: 'intern',
  account_status: 'active',
  created_at: '2026-12-02T08:00:00+08:00',
  intern_profile: {
    id: 202,
    intern_code: 'OJT-2026-0022',
    last_name: 'Dela Cruz',
    first_name: 'Juan',
    middle_name: null,
    school: 'UP Diliman',
    course: 'BSCS',
    contact_number: null,
    required_minutes: 30000,
    required_hours: 500,
    start_date: '2026-12-05',
    expected_end_date: null,
    ojt_status: 'ongoing',
    completed_at: null,
    approved_at: '2026-12-03T10:15:00+08:00',
    rejection_reason: null,
  },
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderAttendancePage() {
  setAuthToken('admin-token')
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: ['/admin/attendance'],
  })
  return render(
    <QueryProvider>
      <AuthProvider>
        <RouterProvider router={memoryRouter} />
      </AuthProvider>
    </QueryProvider>,
  )
}

describe('AttendancePage', () => {
  beforeEach(() => {
    clearAuthToken()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    clearAuthToken()
  })

  it('opens the arrangement dialog and saves a Morning Only arrangement', async () => {
    const user = userEvent.setup()
    const postedBodies: Array<Record<string, unknown>> = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      const method = init?.method ?? 'GET'

      if (url.endsWith('/auth/me')) {
        return jsonResponse({ data: adminUser })
      }

      if (url.includes('/admin/interns')) {
        return jsonResponse({
          data: [activeIntern],
          meta: { current_page: 1, from: 1, last_page: 1, per_page: 100, to: 1, total: 1 },
        })
      }

      if (url.includes('/admin/arrangements') && method === 'GET') {
        return jsonResponse({
          data: [],
          meta: { current_page: 1, from: null, last_page: 1, per_page: 15, to: null, total: 0 },
        })
      }

      if (url.includes('/admin/arrangements') && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        postedBodies.push(body)
        return jsonResponse(
          {
            data: [
              {
                id: 10,
                intern_profile_id: 202,
                work_date: body.start_date,
                arrangement: body.arrangement,
                reason: body.reason,
                set_by: 1,
              },
            ],
          },
          201,
        )
      }

      return jsonResponse({ message: 'Not found' }, 404)
    })

    renderAttendancePage()

    expect(await screen.findByText(/No special duty schedules yet/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Set Half-Day \/ Special Duty/i }))

    const internSelect = await screen.findByLabelText(/^Intern$/i)
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Juan Dela Cruz/i })).toBeInTheDocument()
    })

    await user.selectOptions(internSelect, '202')
    await user.click(screen.getByLabelText(/Afternoon Only/i))
    await user.type(screen.getByLabelText(/Reason/i), 'Morning exam')
    await user.click(screen.getByRole('button', { name: /Save Duty Schedule/i }))

    await waitFor(() => {
      expect(postedBodies).toHaveLength(1)
    })

    expect(postedBodies[0].intern_profile_id).toBe(202)
    expect(postedBodies[0].arrangement).toBe('afternoon_only')
    expect(postedBodies[0].reason).toBe('Morning exam')
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Saved duty schedule for 1 entry.',
    )

    // Verify By School target mode submits school instead of intern_profile_id
    await user.click(screen.getByRole('button', { name: /Set Half-Day \/ Special Duty/i }))
    await user.click(screen.getByRole('button', { name: /By School/i }))
    const schoolSelect = await screen.findByLabelText(/^School$/i)
    await user.selectOptions(schoolSelect, 'UP Diliman')
    await user.click(screen.getByRole('button', { name: /Save Duty Schedule/i }))

    await waitFor(() => {
      expect(postedBodies).toHaveLength(2)
    })
    expect(postedBodies[1].school).toBe('UP Diliman')
    expect(postedBodies[1].intern_profile_id).toBeUndefined()
  })
})
