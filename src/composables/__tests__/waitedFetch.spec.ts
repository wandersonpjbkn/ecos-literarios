import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiTimeoutError } from '@/composables/apiError'
import { GIVE_UP_AFTER_MS, SLOW_AFTER_MS, useApiWait } from '@/composables/apiWait'
import { getBookForEdit, getMe, useApi, verifyAuth } from '@/composables/useApi'

const books = { books: [] as unknown[], loading: false, error: null as string | null, savedAt: 0 }

vi.mock('@/data/config', () => ({ API_BASE: 'https://api.test' }))
vi.mock('@/composables/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }) } },
}))
vi.mock('@/stores', () => ({ useBooksStore: () => books }))
vi.mock('@/composables', () => ({ useErrorReporter: () => ({ captureException: () => undefined }) }))

const { isSlow } = useApiWait()

const hangUntilAborted = vi.fn(
  (_url: string, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    }),
)

beforeEach(() => {
  vi.useFakeTimers()
  hangUntilAborted.mockClear()
  vi.stubGlobal('fetch', hangUntilAborted)
  books.books = []
})

afterEach(async () => {
  await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS)
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('calls that wait for the API', () => {
  it('flag the long wait after the slow threshold', async () => {
    const call = getMe().catch(() => undefined)
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(true)
    await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS)
    await call
    expect(isSlow.value).toBe(false)
  })

  it('give up at the limit with a timeout error', async () => {
    const call = getMe()
    const settled = expect(call).rejects.toBeInstanceOf(ApiTimeoutError)
    await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS)
    await settled
  })

  it('do not give up before the limit', async () => {
    let settled = false
    getMe()
      .catch(() => undefined)
      .finally(() => (settled = true))
    await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS - 1)
    expect(settled).toBe(false)
  })

  it('cover the sign-in check too', async () => {
    const call = verifyAuth('token')
    const settled = expect(call).rejects.toBeInstanceOf(ApiTimeoutError)
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(true)
    await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS)
    await settled
  })

  it('keep the catalog refresh quiet while books are already on screen', async () => {
    books.books = [{ id: '1' }]
    const call = useApi().fetchBooks()
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(false)
    await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS)
    await call
    expect(books.error).toMatch(/demorou/)
  })

  it('flag the first catalog load when there is nothing on screen', async () => {
    const call = useApi().fetchBooks()
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(true)
    await vi.advanceTimersByTimeAsync(GIVE_UP_AFTER_MS)
    await call
  })

  it('stop when the caller gives up, without calling it a timeout', async () => {
    const caller = new AbortController()
    const call = getBookForEdit('book-1', caller.signal).catch((err: unknown) => err)
    await vi.advanceTimersByTimeAsync(1000)

    caller.abort()
    const failure = await call

    expect(failure).not.toBeInstanceOf(ApiTimeoutError)
    expect((failure as DOMException).name).toBe('AbortError')
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(false)
  })
})
