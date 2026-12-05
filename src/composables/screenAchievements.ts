import { watch } from 'vue'

import { useAuthStore } from '@/stores'

import { unlockScreenAchievement } from '@/composables/achievementSync'

const LOGO_TAPS = 7
const LOGO_PAUSE_MS = 1500

export function streak(size: number, pauseMs: number, onReach: () => void) {
  let count = 0
  let last = 0

  const hit = () => {
    const now = Date.now()
    count = count > 0 && now - last <= pauseMs ? count + 1 : 1
    last = now
    if (count < size) return
    count = 0
    onReach()
  }

  const reset = () => {
    count = 0
  }

  return { hit, reset }
}

const logoTaps = streak(LOGO_TAPS, LOGO_PAUSE_MS, () => void unlockScreenAchievement('logo_taps'))

export const tapLogo = () => logoTaps.hit()

export function startFrameAchievements(): () => void {
  const auth = useAuthStore()
  const installed = window.matchMedia('(display-mode: standalone)').matches

  const onOffline = () => void unlockScreenAchievement('offline')

  const stopUser = watch(
    () => auth.user?._id,
    (userId) => {
      if (!userId) return
      if (installed) void unlockScreenAchievement('home_screen')
      if (!navigator.onLine) onOffline()
    },
    { immediate: true },
  )
  window.addEventListener('offline', onOffline)

  return () => {
    window.removeEventListener('offline', onOffline)
    stopUser()
  }
}
