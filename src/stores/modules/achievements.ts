import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { AchievementsView, EarnedMedal, LockedMedal } from '@/types'

export const useAchievementsStore = defineStore('achievements', () => {
  const earned = ref<EarnedMedal[]>([])
  const locked = ref<LockedMedal[]>([])
  const hidden = ref(0)
  const loadedFor = ref<string | null>(null)
  const failed = ref(false)

  const replaceAll = (userId: string, view: AchievementsView) => {
    earned.value = view.earned
    locked.value = view.locked
    hidden.value = view.hidden
    loadedFor.value = userId
    failed.value = false
  }

  const markSeen = (keys: string[]) => {
    const shown = new Set(keys)
    earned.value = earned.value.map((medal) => (shown.has(medal.key) ? { ...medal, seen: true } : medal))
  }

  const markAnnounced = (keys: string[]) => {
    const shown = new Set(keys)
    earned.value = earned.value.map((medal) => (shown.has(medal.key) ? { ...medal, announced: true } : medal))
  }

  const markFailed = () => {
    failed.value = true
  }

  const clear = () => {
    earned.value = []
    locked.value = []
    hidden.value = 0
    loadedFor.value = null
    failed.value = false
  }

  return { earned, locked, hidden, loadedFor, failed, replaceAll, markSeen, markAnnounced, markFailed, clear }
})
