import { afterEach, describe, expect, it, vi } from 'vitest'

import { pingServer } from '@/composables/useApi'

vi.mock('@/data/config', () => ({ API_BASE: 'https://api.test' }))
vi.mock('@/composables/supabase', () => ({ supabase: {} }))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('pingServer', () => {
  it('asks the health route without cache and without credentials', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response('{}')))
    vi.stubGlobal('fetch', fetchMock)

    await pingServer()

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith('https://api.test/health', { cache: 'no-store' })
  })

  it('stays quiet when the network fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    )

    await expect(pingServer()).resolves.toBeUndefined()
  })
})
