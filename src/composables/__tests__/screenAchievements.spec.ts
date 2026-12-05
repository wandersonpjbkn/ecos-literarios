import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

import type { AuthUser } from '@/types'

import { useAuthStore } from '@/stores'

import { unlockScreenAchievement } from '@/composables/achievementSync'
import {
  isFoundingDate,
  openFromSearch,
  startFrameAchievements,
  streak,
  tapLogo,
  watchCatalogSearch,
} from '@/composables/screenAchievements'

vi.mock('@/composables/achievementSync', () => ({ unlockScreenAchievement: vi.fn(() => Promise.resolve()) }))

const person = (id: string): AuthUser => ({ _id: id, email: `${id}@ecos.test`, name: id, role: 'viewer' })

const setOnline = (online: boolean) => {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online })
  window.dispatchEvent(new Event(online ? 'online' : 'offline'))
}

const installed = (standalone: boolean) =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation(
      (query: string) => ({ matches: standalone && query === '(display-mode: standalone)' }) as MediaQueryList,
    )

let stop: () => void = () => undefined

beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(unlockScreenAchievement).mockClear()
  setOnline(true)
})

afterEach(() => {
  stop()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('streak', () => {
  it('reaches after the given hits in a row, once, and starts over', () => {
    vi.useFakeTimers()
    const reach = vi.fn()
    const taps = streak(3, 1500, reach)

    taps.hit()
    taps.hit()
    expect(reach).not.toHaveBeenCalled()
    taps.hit()
    expect(reach).toHaveBeenCalledTimes(1)
    taps.hit()
    taps.hit()
    expect(reach).toHaveBeenCalledTimes(1)
  })

  it('starts over after a pause longer than the limit', () => {
    vi.useFakeTimers()
    const reach = vi.fn()
    const taps = streak(3, 1500, reach)

    taps.hit()
    taps.hit()
    vi.advanceTimersByTime(1501)
    taps.hit()
    taps.hit()
    expect(reach).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1500)
    taps.hit()
    expect(reach).toHaveBeenCalledTimes(1)
  })

  it('starts over when asked', () => {
    const reach = vi.fn()
    const taps = streak(2, 1500, reach)

    taps.hit()
    taps.reset()
    taps.hit()
    expect(reach).not.toHaveBeenCalled()
  })
})

describe('tapLogo', () => {
  it('unlocks Toque no logo at the seventh tap in a row', () => {
    vi.useFakeTimers()
    for (let tap = 0; tap < 6; tap++) tapLogo()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    tapLogo()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('logo_taps')
  })
})

describe('startFrameAchievements', () => {
  it('unlocks Na tela inicial for someone in the installed app, also when signing in later', async () => {
    installed(true)
    stop = startFrameAchievements()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    useAuthStore().user = person('ana')
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('home_screen')
  })

  it('does not unlock Na tela inicial in the browser tab', async () => {
    installed(false)
    useAuthStore().user = person('ana')
    stop = startFrameAchievements()
    await nextTick()

    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('home_screen')
  })

  it('unlocks Sem sinal when the internet drops, and when someone signs in without it', async () => {
    installed(false)
    useAuthStore().user = person('ana')
    stop = startFrameAchievements()

    setOnline(false)
    expect(unlockScreenAchievement).toHaveBeenCalledWith('offline')

    vi.mocked(unlockScreenAchievement).mockClear()
    useAuthStore().user = person('bia')
    await nextTick()
    expect(unlockScreenAchievement).toHaveBeenCalledWith('offline')
  })

  it('stops listening when stopped', () => {
    installed(false)
    useAuthStore().user = person('ana')
    stop = startFrameAchievements()
    stop()

    setOnline(false)

    expect(unlockScreenAchievement).not.toHaveBeenCalled()
  })
})

describe('isFoundingDate', () => {
  it('knows the club birthday written as 15/05 or 15 de maio', () => {
    expect(['15/05', ' 15/05 ', '15 de maio', '15 De  Maio'].map(isFoundingDate)).toEqual([true, true, true, true])
  })

  it('does not take other dates nor a longer search', () => {
    expect(['15/06', '5/05', '15/05/2020', 'livro de 15 de maio', '15 maio'].map(isFoundingDate)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ])
  })
})

describe('watchCatalogSearch', () => {
  const mountSearch = (ready = true) => {
    const term = ref('')
    const results = ref(3)
    const loaded = ref(ready)
    stop = watchCatalogSearch({ term, results, ready: loaded })
    return { term, results, loaded }
  }

  it('unlocks Busca no vazio when a search finds nothing', async () => {
    const { term, results } = mountSearch()

    term.value = 'zzz'
    results.value = 0
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('empty_search')
  })

  it('does not take an empty catalog or a page without a search as an empty search', async () => {
    const { term, results, loaded } = mountSearch(false)
    term.value = 'zzz'
    results.value = 0
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    loaded.value = true
    term.value = ''
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()
  })

  it('unlocks Data de fundação for the club birthday, with or without results', async () => {
    const { term } = mountSearch()

    term.value = '15 de maio'
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('founding_date')
    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('empty_search')
  })
})

describe('openFromSearch', () => {
  it('unlocks Achado when a book opens from a search, and not without one', () => {
    openFromSearch('')
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    openFromSearch('circe')

    expect(unlockScreenAchievement).toHaveBeenCalledWith('found')
  })
})
