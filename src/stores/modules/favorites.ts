import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { FavoriteEntry } from '@/types'

export const useFavoritesStore = defineStore('favorites', () => {
  const bookIds = ref<Set<string>>(new Set())
  const loadedFor = ref<string | null>(null)

  const replaceAll = (userId: string, entries: FavoriteEntry[]) => {
    bookIds.value = new Set(entries.map((entry) => entry.book_id))
    loadedFor.value = userId
  }

  const set = (bookId: string, favorite: boolean) => {
    const next = new Set(bookIds.value)
    if (favorite) next.add(bookId)
    else next.delete(bookId)
    bookIds.value = next
  }

  const clear = () => {
    bookIds.value = new Set()
    loadedFor.value = null
  }

  return { bookIds, loadedFor, replaceAll, set, clear }
})
