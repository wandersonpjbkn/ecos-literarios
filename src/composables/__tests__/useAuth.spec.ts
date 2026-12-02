import { describe, expect, it, vi } from 'vitest'

import { ApiTimeoutError } from '@/composables/apiError'
import { verifyAuth } from '@/composables/useApi'
import { CallbackError, useAuth } from '@/composables/useAuth'

vi.mock('@/composables/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: { access_token: 'token' } } }) } },
}))
vi.mock('@/composables/useApi', () => ({ verifyAuth: vi.fn() }))
vi.mock('@/stores', () => ({ useAuthStore: () => ({ setSession: vi.fn() }) }))
vi.mock('@/composables', () => ({ useErrorReporter: () => ({ captureException: vi.fn(), setUser: vi.fn() }) }))

describe('handleCallback', () => {
  it('treats a sign-in check that ran out of time as the platform being down', async () => {
    vi.mocked(verifyAuth).mockRejectedValueOnce(new ApiTimeoutError('https://api.test/auth/verify', 'POST'))

    const failure = await useAuth()
      .handleCallback()
      .catch((err: unknown) => err)

    expect(failure).toBeInstanceOf(CallbackError)
    expect((failure as CallbackError).reason).toBe('platform')
  })
})
