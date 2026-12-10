import { z } from 'zod'

export const editInternSchema = z
  .object({
    first_name: z.string().trim().min(1, 'First name is required.').max(100),
    middle_name: z.string().trim().max(100).optional(),
    last_name: z.string().trim().min(1, 'Last name is required.').max(100),
    school: z.string().trim().min(1, 'School is required.').max(255),
    course: z.string().trim().min(1, 'Course is required.').max(255),
    contact_number: z.string().trim().max(30).optional(),
    required_hours: z.coerce
      .number({ message: 'Required hours must be a whole number.' })
      .int('Required hours must be a whole number.')
      .min(1, 'Minimum is 1 hour.')
      .max(5000, 'Maximum is 5,000 hours.'),
    start_date: z.string().min(1, 'Start date is required.'),
    expected_end_date: z.string().optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) => {
      if (!data.expected_end_date || !data.start_date) return true
      return data.expected_end_date >= data.start_date
    },
    {
      message: 'Expected end date must be on or after the start date.',
      path: ['expected_end_date'],
    },
  )

export type EditInternFormInput = z.input<typeof editInternSchema>
export type EditInternFormValues = z.output<typeof editInternSchema>
