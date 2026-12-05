import { beforeEach, describe, expect, it } from 'vitest'

import { useAchievementSound } from '@/composables/achievementSound'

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
