import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { playAchievementSound, useAchievementSound } from '@/composables/achievementSound'

beforeEach(() => {
  localStorage.clear()
})

describe('useAchievementSound', () => {
  it('plays by default on a device that never chose', () => {
    expect(useAchievementSound().soundOn.value).toBe(true)
  })

  it('keeps the choice on this device', () => {
    useAchievementSound().setSound(false)

    expect(useAchievementSound().soundOn.value).toBe(false)

    useAchievementSound().setSound(true)
    expect(useAchievementSound().soundOn.value).toBe(true)
  })

  it('plays again once the device data is cleared', () => {
    useAchievementSound().setSound(false)
    localStorage.clear()

    expect(useAchievementSound().soundOn.value).toBe(true)
  })
})

describe('playAchievementSound', () => {
  const played: Array<{ volume: number; currentTime: number }> = []
  const activation = (active: boolean) =>
    Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { hasBeenActive: active } })

  beforeEach(() => {
    played.length = 0
    vi.stubGlobal(
      'Audio',
      class {
        volume = 1
        currentTime = 3
        play() {
          played.push({ volume: this.volume, currentTime: this.currentTime })
          return Promise.resolve()
        }
      },
    )
    activation(true)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('plays from the start at the chosen volume', () => {
    playAchievementSound()

    expect(played).toEqual([{ volume: 0.45, currentTime: 0 }])
  })

  it('stays quiet when the device chose no sound', () => {
    useAchievementSound().setSound(false)
    playAchievementSound()

    expect(played).toEqual([])
  })

  it('stays quiet before the person has touched the page', () => {
    activation(false)
    playAchievementSound()

    expect(played).toEqual([])
  })
})
