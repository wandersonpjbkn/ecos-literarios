import { ref, shallowRef } from 'vue'

import type { BookForEdit } from '@/types'

import { errorText } from '@/composables/apiError'
import { getBookForEdit } from '@/composables/useApi'
import { useErrorReporter } from '@/composables/useErrorReporter'

type Focus = 'porque'
type ReturnFocus = () => HTMLElement | null | undefined
type EditOptions = { field?: Focus; fallback?: ReturnFocus }
export type BookChange = { kind: 'saved' | 'removed'; id?: string }

const book = ref<BookForEdit | null>(null)
const title = ref('')
const focus = ref<Focus | undefined>()
const returnFocus = shallowRef<ReturnFocus | undefined>()
const isOpen = ref(false)
const loadingId = ref<string | null>(null)
const loadingField = ref<Focus | undefined>()
const error = ref('')
const lastChange = shallowRef<BookChange | null>(null)
const lastEdit = shallowRef<{ bookId: string; options: EditOptions } | null>(null)

export function useBookForm() {
  const openAdd = ({ title: typedTitle = '', fallback }: { title?: string; fallback?: ReturnFocus } = {}) => {
    book.value = null
    title.value = typedTitle
    focus.value = undefined
    returnFocus.value = fallback
    error.value = ''
    isOpen.value = true
  }

  const openEdit = async (bookId: string, options: EditOptions = {}) => {
    if (loadingId.value !== null) return
    loadingId.value = bookId
    loadingField.value = options.field
    lastEdit.value = { bookId, options }
    error.value = ''
    try {
      book.value = await getBookForEdit(bookId)
      title.value = ''
      focus.value = options.field
      returnFocus.value = options.fallback
      isOpen.value = true
    } catch (err) {
      error.value = errorText(err, 'Não foi possível abrir este livro para editar. Tente de novo.')
      useErrorReporter().captureException(err, { context: 'useBookForm.openEdit' })
    } finally {
      loadingId.value = null
      loadingField.value = undefined
    }
  }

  const retryEdit = async () => {
    if (lastEdit.value) await openEdit(lastEdit.value.bookId, lastEdit.value.options)
  }

  const isOpening = (bookId: string, field?: Focus) => loadingId.value === bookId && loadingField.value === field

  const dismissError = () => {
    error.value = ''
  }

  const close = () => {
    isOpen.value = false
    book.value = null
  }

  const notify = (change: BookChange) => {
    lastChange.value = change
  }

  return {
    book,
    title,
    focus,
    returnFocus,
    isOpen,
    loadingId,
    error,
    lastChange,
    openAdd,
    openEdit,
    retryEdit,
    isOpening,
    dismissError,
    close,
    notify,
  }
}
