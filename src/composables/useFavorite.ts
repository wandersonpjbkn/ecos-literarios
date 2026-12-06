import { computed, watch, type Ref } from 'vue'

import { useAuthStore, useFavoritesStore } from '@/stores'

import { loadAccountList } from '@/composables/accountList'
import { reloadAchievements } from '@/composables/achievementSync'
import { getMyFavorites, removeFavorite, saveFavorite } from '@/composables/useApi'
import { useBookAction } from '@/composables/useBookAction'

export const loadMyFavorites = (userId: string | undefined) =>
  loadAccountList(useFavoritesStore(), getMyFavorites, 'useFavorite.load', userId)

export function useFavorite(bookId: Ref<string | undefined>) {
  const auth = useAuthStore()
  const store = useFavoritesStore()

  const { pending, error, canWrite, run, retry } = useBookAction(bookId)

  const isFavorite = computed(() => !!bookId.value && store.bookIds.has(bookId.value))

  const toggle = () =>
    run(async (id) => {
      await loadMyFavorites(auth.user?._id)
      const next = !store.bookIds.has(id)
      if (next) await saveFavorite(id)
      else await removeFavorite(id)
      store.set(id, next)
      reloadAchievements()
    }, 'Não foi possível salvar o favorito. Tente de novo.')

  watch(() => auth.user?._id, loadMyFavorites, { immediate: true })

  return { isFavorite, pending, error, canWrite, toggle, retry }
}
