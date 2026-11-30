import { useAuthStore } from '@/stores'

import { useErrorReporter } from '@/composables/useErrorReporter'

interface AccountListStore<T> {
  loadedFor: string | null
  clear: () => void
  replaceAll: (userId: string, entries: T[]) => void
}

const inFlight = new WeakMap<object, { userId: string; done: Promise<void> }>()

export const loadAccountList = <T>(
  store: AccountListStore<T>,
  fetchEntries: () => Promise<T[]>,
  context: string,
  userId: string | undefined,
): Promise<void> => {
  if (userId && store.loadedFor === userId) return Promise.resolve()
  const running = inFlight.get(store)
  if (userId && running?.userId === userId) return running.done
  store.clear()
  if (!userId) return Promise.resolve()

  const load = async () => {
    try {
      const entries = await fetchEntries()
      if (useAuthStore().user?._id !== userId) return
      store.replaceAll(userId, entries)
    } catch (err) {
      useErrorReporter().captureException(err, { context })
    }
  }
  const done: Promise<void> = load().finally(() => {
    if (inFlight.get(store)?.done === done) inFlight.delete(store)
  })
  inFlight.set(store, { userId, done })
  return done
}
