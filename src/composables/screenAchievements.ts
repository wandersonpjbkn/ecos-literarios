import { watch, type Ref } from 'vue'

import { useAuthStore } from '@/stores'

import { unlockScreenAchievement } from '@/composables/achievementSync'

const LOGO_TAPS = 7
const LOGO_PAUSE_MS = 1500
const FOUNDING_DATE = ['15/05', '15 de maio']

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

export const isFoundingDate = (term: string) => FOUNDING_DATE.includes(term.trim().toLowerCase().replace(/\s+/g, ' '))

export const openFromSearch = (term: string) => {
  if (term.trim()) void unlockScreenAchievement('found')
}

export function watchCatalogSearch({
  term,
  results,
  ready,
}: {
  term: Ref<string>
  results: Ref<number>
  ready: Ref<boolean>
}): () => void {
  const stopEmpty = watch([term, results, ready], ([text, count, loaded]) => {
    if (loaded && text.trim() && count === 0) void unlockScreenAchievement('empty_search')
  })
  const stopDate = watch(term, (text) => {
    if (isFoundingDate(text)) void unlockScreenAchievement('founding_date')
  })
  return () => {
    stopEmpty()
    stopDate()
  }
}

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
