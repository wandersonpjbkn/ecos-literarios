import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import type { AuthUser } from '@/types'

import { useAuthStore } from '@/stores'

import { unlockScreenAchievement } from '@/composables/achievementSync'
import { startFrameAchievements, streak, tapLogo } from '@/composables/screenAchievements'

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
