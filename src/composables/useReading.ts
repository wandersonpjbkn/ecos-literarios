import { computed, ref, watch, type Ref } from 'vue'

import type { ReadingCounts, ReadingStatus } from '@/types'

import { useAuthStore, useReadingStore } from '@/stores'

import { loadAccountList } from '@/composables/accountList'
import { reloadAchievements } from '@/composables/achievementSync'
import { getMyReading, getReadingCounts, removeReading, saveReading } from '@/composables/useApi'
import { useBookAction } from '@/composables/useBookAction'
import { useErrorReporter } from '@/composables/useErrorReporter'

export const loadMyReading = (userId: string | undefined) =>
  loadAccountList(useReadingStore(), getMyReading, 'useReading.load', userId)

export function useReading(bookId: Ref<string | undefined>) {
  const auth = useAuthStore()
  const store = useReadingStore()

  const { pending, error, canWrite, run, retry } = useBookAction(bookId)

  const counts = ref<ReadingCounts | null>(null)

  const status = computed(() => (bookId.value ? store.statuses[bookId.value] : undefined))

  const loadCounts = async () => {
    const id = bookId.value
    if (!id) return
    try {
      const next = await getReadingCounts(id)
      if (bookId.value === id) counts.value = next
    } catch (err) {
      if (bookId.value === id) counts.value = null
      useErrorReporter().captureException(err, { context: 'useReading.loadCounts' })
    }
  }

  const change = (next: ReadingStatus | null) =>
    run(async (id) => {
      await loadMyReading(auth.user?._id)
      if (next) await saveReading(id, next)
      else await removeReading(id)
      store.set(id, next)
      reloadAchievements()
      await loadCounts()
    }, 'Não foi possível salvar. Tente de novo.')

  watch(() => auth.user?._id, loadMyReading, { immediate: true })
  watch(bookId, loadCounts, { immediate: true })

  return { status, counts, pending, error, canWrite, change, retry }
}
