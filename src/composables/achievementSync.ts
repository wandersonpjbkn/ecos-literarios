import { watch } from 'vue'

import { noticeGroups } from '@/data/achievements'
import type { EarnedMedal } from '@/types'

import { useAchievementsStore, useAuthStore } from '@/stores'

import { useAchievementNotices } from '@/composables/achievementNotices'
import {
  getMyAchievements,
  markAchievementsAnnounced,
  markAchievementsSeen,
  unlockAchievement,
} from '@/composables/useApi'
import { useErrorReporter } from '@/composables/useErrorReporter'

let reloadNow: (() => Promise<void>) | null = null

const report = (err: unknown, context: string) => {
  if (navigator.onLine) useErrorReporter().captureException(err, { context })
}

export const reloadAchievements = () => reloadNow?.() ?? Promise.resolve()

export const unlockScreenAchievement = async (key: string, bookId?: string): Promise<void> => {
  if (!useAuthStore().user) return
  try {
    const { earned } = await unlockAchievement(key, bookId)
    if (earned.length > 0) await reloadAchievements()
  } catch (err) {
    report(err, 'achievementSync.unlock')
  }
}

export const seeAchievements = async (keys: string[]): Promise<void> => {
  const userId = useAuthStore().user?._id
  if (!userId || keys.length === 0) return
  try {
    await markAchievementsSeen(keys)
    if (useAuthStore().user?._id === userId) useAchievementsStore().markSeen(keys)
  } catch (err) {
    report(err, 'achievementSync.seen')
  }
}

export function startAchievementSync(): () => void {
  const auth = useAuthStore()
  const store = useAchievementsStore()
  const notices = useAchievementNotices()
  let announcedHere = new Set<string>()

  const announce = async (userId: string, earned: EarnedMedal[]) => {
    const fresh = earned.filter(
      ({ key, count, seen, announced }) => !seen && !announced && !announcedHere.has(`${key}:${count}`),
    )
    if (fresh.length === 0) return
    fresh.forEach(({ key, count }) => announcedHere.add(`${key}:${count}`))
    const keys = fresh.map(({ key }) => key)
    notices.show(noticeGroups(earned, keys))
    try {
      await markAchievementsAnnounced(keys)
      if (auth.user?._id === userId) store.markAnnounced(keys)
    } catch (err) {
      report(err, 'achievementSync.announced')
    }
  }

  let running: Promise<void> | null = null
  let readAgain = false

  const read = async (userId: string) => {
    try {
      const view = await getMyAchievements()
      if (auth.user?._id !== userId) return
      store.replaceAll(userId, view)
      void announce(userId, view.earned)
    } catch (err) {
      if (auth.user?._id !== userId) return
      store.markFailed()
      report(err, 'achievementSync.load')
    }
  }

  const load = (): Promise<void> => {
    if (running) {
      readAgain = true
      return running
    }
    const done: Promise<void> = (async () => {
      do {
        readAgain = false
        const userId = auth.user?._id
        if (!userId) return
        await read(userId)
      } while (readAgain)
    })().finally(() => {
      if (running === done) running = null
    })
    running = done
    return done
  }

  const stopUser = watch(
    () => auth.user?._id,
    (userId) => {
      store.clear()
      notices.clear()
      announcedHere = new Set()
      if (userId) load()
    },
    { immediate: true },
  )

  reloadNow = load

  return () => {
    reloadNow = null
    stopUser()
  }
}
