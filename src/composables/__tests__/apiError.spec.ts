import { describe, expect, it } from 'vitest'

import { ApiError, ApiTimeoutError, errorText } from '@/composables/apiError'

const FALLBACK = 'Não foi possível salvar o nome. Tente de novo.'

describe('errorText', () => {
  it('shows the screen text when the call ran out of time', () => {
    expect(errorText(new ApiTimeoutError('https://api.test/users/me', 'PATCH'), FALLBACK)).toBe(FALLBACK)
  })

  it('keeps the message the server sent', () => {
    expect(errorText(new ApiError('Esse nome já está em uso.', 409, 'PATCH /users/me'), FALLBACK)).toBe(
      'Esse nome já está em uso.',
    )
  })

  it('falls back for anything that is not an API error', () => {
    expect(errorText(new TypeError('Failed to fetch'), FALLBACK)).toBe(FALLBACK)
  })
})
