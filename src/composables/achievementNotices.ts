import { readonly, ref } from 'vue'

type AchievementNotice = { id: number; keys: string[]; since: number }

const notices = ref<AchievementNotice[]>([])
let lastId = 0

const show = (keys: string[]) => {
  if (keys.length === 0) return
  lastId += 1
  notices.value = [...notices.value, { id: lastId, keys, since: Date.now() }]
}

const dismiss = (id: number) => {
  notices.value = notices.value.filter((notice) => notice.id !== id)
}

const clear = () => {
  notices.value = []
}

export const useAchievementNotices = () => ({ notices: readonly(notices), show, dismiss, clear })
