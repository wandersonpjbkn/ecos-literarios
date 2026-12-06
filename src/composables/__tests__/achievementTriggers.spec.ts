import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import { reloadAchievements } from '@/composables/achievementSync'
import { useFavorite } from '@/composables/useFavorite'
import { useReading } from '@/composables/useReading'

const fail = { saving: false }

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn(), currentRoute: ref({ fullPath: '/' }) }) }))
vi.mock('@/composables/useCanWrite', () => ({ useCanWrite: () => ref(true) }))
vi.mock('@/composables/accountList', () => ({ loadAccountList: () => Promise.resolve() }))
vi.mock('@/composables/useErrorReporter', () => ({ useErrorReporter: () => ({ captureException: () => undefined }) }))
vi.mock('@/composables/achievementSync', () => ({ reloadAchievements: vi.fn(() => Promise.resolve()) }))
vi.mock('@/stores', () => ({
  useAuthStore: () => ({ isLoggedIn: true, user: { _id: 'ana' } }),
  useReadingStore: () => ({ statuses: {}, set: vi.fn() }),
  useFavoritesStore: () => ({ bookIds: new Set<string>(), set: vi.fn() }),
}))
vi.mock('@/composables/useApi', () => {
  const save = () => (fail.saving ? Promise.reject(new Error('down')) : Promise.resolve({}))
  return {
    getMyReading: vi.fn(),
    getMyFavorites: vi.fn(),
    getReadingCounts: vi.fn(() => Promise.resolve({ quero_ler: 0, lido: 0 })),
    saveReading: vi.fn(save),
    removeReading: vi.fn(save),
    saveFavorite: vi.fn(save),
    removeFavorite: vi.fn(save),
  }
})

describe('achievements are read again after the actions that can earn them', () => {
  it('after marking a reading, and not when it fails', async () => {
    vi.mocked(reloadAchievements).mockClear()
    const { change } = useReading(ref('book-1'))

    await change('lido')
    expect(reloadAchievements).toHaveBeenCalledTimes(1)

    fail.saving = true
    await change('quero_ler')
    fail.saving = false
    expect(reloadAchievements).toHaveBeenCalledTimes(1)
  })

  it('after favoriting, and not when it fails', async () => {
    vi.mocked(reloadAchievements).mockClear()
    const { toggle } = useFavorite(ref('book-1'))

    await toggle()
    expect(reloadAchievements).toHaveBeenCalledTimes(1)

    fail.saving = true
    await toggle()
    fail.saving = false
    expect(reloadAchievements).toHaveBeenCalledTimes(1)
  })
})
