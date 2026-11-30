import { useAuthStore } from '@/stores'

import { useErrorReporter } from '@/composables/useErrorReporter'

interface AccountListStore<T> {
  loadedFor: string | null
  clear: () => void
  replaceAll: (userId: string, entries: T[]) => void
}

export const loadAccountList = async <T>(
  store: AccountListStore<T>,
  fetchEntries: () => Promise<T[]>,
  context: string,
  userId: string | undefined,
) => {
  if (userId && store.loadedFor === userId) return
  store.clear()
  if (!userId) return
  try {
    const entries = await fetchEntries()
    if (useAuthStore().user?._id !== userId) return
    store.replaceAll(userId, entries)
  } catch (err) {
    useErrorReporter().captureException(err, { context })
  }
}
