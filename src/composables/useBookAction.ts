import { ref, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores'

import { errorText } from '@/composables/apiError'
import { useCanWrite } from '@/composables/useCanWrite'

export function useBookAction(bookId: Ref<string | undefined>) {
  const router = useRouter()
  const auth = useAuthStore()
  const canWrite = useCanWrite()

  const pending = ref(false)
  const error = ref('')

  let lastRun: (() => Promise<void>) | null = null

  const run = async (action: (id: string) => Promise<void>, fallback: string) => {
    lastRun = () => run(action, fallback)
    const id = bookId.value
    if (!id || !canWrite.value || pending.value) return
    if (!auth.isLoggedIn) {
      await router.push({ name: 'auth-login', query: { voltar: router.currentRoute.value.fullPath } })
      return
    }
    pending.value = true
    error.value = ''
    try {
      await action(id)
    } catch (err) {
      if (bookId.value === id) error.value = errorText(err, fallback)
    } finally {
      pending.value = false
    }
  }

  const retry = async () => {
    if (lastRun) await lastRun()
  }

  watch(bookId, () => (error.value = ''))

  return { pending, error, canWrite, run, retry }
}
