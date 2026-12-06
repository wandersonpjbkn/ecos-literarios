import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getMyAchievements,
  markAchievementsAnnounced,
  markAchievementsSeen,
  unlockAchievement,
} from '@/composables/useApi'

vi.mock('@/data/config', () => ({ API_BASE: 'https://api.test' }))
vi.mock('@/composables/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: { access_token: 'token' } } }) } },
}))
vi.mock('@/stores', () => ({ useBooksStore: () => ({}) }))
vi.mock('@/composables', () => ({ useErrorReporter: () => ({ captureException: () => undefined }) }))

const answer = vi.fn((_url: string, _init?: RequestInit) =>
  Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 })),
)

const lastCall = () => {
  const [url, init] = answer.mock.lastCall ?? []
  return { url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined }
}

beforeEach(() => {
  answer.mockClear()
  vi.stubGlobal('fetch', answer)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('achievement calls', () => {
  it('reads the achievements of the signed-in person', async () => {
    await getMyAchievements()
    expect(lastCall()).toEqual({ url: 'https://api.test/users/me/achievements', method: 'GET', body: undefined })
  })

  it('unlocks a screen achievement by its key, with the book only when given', async () => {
    await unlockAchievement('lost_page')
    expect(lastCall()).toEqual({ url: 'https://api.test/users/me/achievements/lost_page', method: 'POST', body: {} })

    await unlockAchievement('where_to_find', 'book-1')
    expect(lastCall()).toEqual({
      url: 'https://api.test/users/me/achievements/where_to_find',
      method: 'POST',
      body: { ref: 'book-1' },
    })
  })

  it('marks as seen only the keys it is given', async () => {
    await markAchievementsSeen(['regular_copper', 'night_owl_copper'])
    expect(lastCall()).toEqual({
      url: 'https://api.test/users/me/achievements/seen',
      method: 'PATCH',
      body: { keys: ['regular_copper', 'night_owl_copper'] },
    })
  })

  it('marks the medals of a notice as announced', async () => {
    await markAchievementsAnnounced(['regular_copper'])
    expect(lastCall()).toEqual({
      url: 'https://api.test/users/me/achievements/announced',
      method: 'PATCH',
      body: { keys: ['regular_copper'] },
    })
  })
})
