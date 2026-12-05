import { watch } from 'vue'

import { useAchievementsStore, useAuthStore } from '@/stores'

import { getMyAchievements, markAchievementsSeen, unlockAchievement } from '@/composables/useApi'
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

  let running: Promise<void> | null = null
  let readAgain = false

  const read = async (userId: string) => {
    try {
      const view = await getMyAchievements()
      if (auth.user?._id === userId) store.replaceAll(userId, view)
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
