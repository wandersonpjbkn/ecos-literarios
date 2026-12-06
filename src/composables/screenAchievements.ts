import { watch, type Ref } from 'vue'

import type { Book } from '@/types'

import { useAuthStore, useBooksStore } from '@/stores'

import { unlockScreenAchievement } from '@/composables/achievementSync'

const LOGO_TAPS = 7
const LOGO_PAUSE_MS = 1500
const FOUNDING_DATE = ['15/05', '15 de maio']
const ORDER_CHANGES = 5
const ORDER_PAUSE_MS = 10_000
const MONDAY = 1
const BOOK_ID = /^[0-9a-f]{24}$/
const SESSION_START = Date.now()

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

export const unlockListEnd = () => void unlockScreenAchievement('to_the_end')

export const openFromSearch = (term: string) => {
  if (term.trim()) void unlockScreenAchievement('found')
}

export const openEco = (now = new Date()) => {
  void unlockScreenAchievement('echo_ear')
  if (now.getDay() === MONDAY) void unlockScreenAchievement('monday_echo')
}

export function watchEcoOfTheWeek(eco: Ref<Book | null>): () => void {
  const auth = useAuthStore()
  return watch(
    [() => eco.value?.id, () => eco.value?.quem_user_id, () => auth.user?._id],
    ([bookId, owner, userId]) => {
      if (userId && owner === userId) void unlockScreenAchievement('your_echo', bookId)
    },
    { immediate: true },
  )
}

export function watchMissingBook(id: Ref<string>, found: Ref<boolean>): () => void {
  const store = useBooksStore()
  return watch(
    [id, found, () => store.loading, () => store.error, () => store.savedAt],
    ([bookId, isFound, loading, error, savedAt]) => {
      if (isFound || loading || error || savedAt < SESSION_START || !BOOK_ID.test(bookId)) return
      void unlockScreenAchievement('ghost')
    },
    { immediate: true },
  )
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

export function watchCatalogOrder(order: Ref<string>): () => void {
  const changes = streak(ORDER_CHANGES, ORDER_PAUSE_MS, () => void unlockScreenAchievement('indecisive'))
  return watch(order, () => {
    void unlockScreenAchievement('other_order')
    changes.hit()
  })
}

export function watchCatalogFilters(filtering: Ref<boolean>): () => void {
  return watch(
    filtering,
    (on) => {
      if (on) void unlockScreenAchievement('digger')
    },
    { immediate: true },
  )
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
