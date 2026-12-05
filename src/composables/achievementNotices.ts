import { readonly, ref } from 'vue'

import type { AchievementNoticeContent } from '@/data/achievements'

type AchievementNotice = { id: number; content: AchievementNoticeContent; since: number }

const notices = ref<AchievementNotice[]>([])
let lastId = 0

const show = (contents: AchievementNoticeContent[]) => {
  if (contents.length === 0) return
  const since = Date.now()
  notices.value = [
    ...notices.value,
    ...contents.map((content) => {
      lastId += 1
      return { id: lastId, content, since }
    }),
  ]
}

const dismiss = (id: number) => {
  notices.value = notices.value.filter((notice) => notice.id !== id)
}

const clear = () => {
  notices.value = []
}

export const useAchievementNotices = () => ({ notices: readonly(notices), show, dismiss, clear })
