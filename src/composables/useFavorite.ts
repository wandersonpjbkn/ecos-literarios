import { computed, ref, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore, useFavoritesStore } from '@/stores'

import { errorText } from '@/composables/apiError'
import { getMyFavorites, removeFavorite, saveFavorite } from '@/composables/useApi'
import { useCanWrite } from '@/composables/useCanWrite'
import { useErrorReporter } from '@/composables/useErrorReporter'

export const loadMyFavorites = async (userId: string | undefined) => {
  const store = useFavoritesStore()
  if (store.loadedFor === userId && userId) return
  store.clear()
  if (!userId) return
  try {
    const entries = await getMyFavorites()
    if (useAuthStore().user?._id !== userId) return
    store.replaceAll(userId, entries)
  } catch (err) {
    useErrorReporter().captureException(err, { context: 'useFavorite.load' })
  }
}

export function useFavorite(bookId: Ref<string | undefined>) {
  const router = useRouter()

  const auth = useAuthStore()
  const store = useFavoritesStore()

  const canWrite = useCanWrite()

  const pending = ref(false)
  const error = ref('')

  const isFavorite = computed(() => !!bookId.value && store.bookIds.has(bookId.value))

  const toggle = async () => {
    const id = bookId.value
    if (!id || !canWrite.value || pending.value) return
    if (!auth.isLoggedIn) {
      await router.push({ name: 'auth-login', query: { voltar: router.currentRoute.value.fullPath } })
      return
    }
    const next = !store.bookIds.has(id)
    pending.value = true
    error.value = ''
    try {
      if (next) await saveFavorite(id)
      else await removeFavorite(id)
      store.set(id, next)
    } catch (err) {
      if (bookId.value === id) error.value = errorText(err, 'Não foi possível salvar o favorito. Tente de novo.')
    } finally {
      pending.value = false
    }
  }

  watch(bookId, () => (error.value = ''))
  watch(() => auth.user?._id, loadMyFavorites, { immediate: true })

  return { isFavorite, pending, error, canWrite, toggle }
}
