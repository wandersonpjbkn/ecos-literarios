import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getBookForEdit } from '@/composables/useApi'
import { useBookForm } from '@/composables/useBookForm'

vi.mock('@/composables/useApi', () => ({ getBookForEdit: vi.fn() }))
vi.mock('@/composables/useErrorReporter', () => ({ useErrorReporter: () => ({ captureException: () => undefined }) }))

const form = useBookForm()

beforeEach(() => {
  vi.mocked(getBookForEdit).mockReset()
  form.close()
})

describe('useBookForm', () => {
  it('retries the last edit with the same book and field', async () => {
    vi.mocked(getBookForEdit).mockRejectedValueOnce(new Error('down'))
    await form.openEdit('book-1', { field: 'porque' })
    expect(form.error.value).not.toBe('')

    vi.mocked(getBookForEdit).mockResolvedValueOnce({ _id: 'book-1' } as never)
    await form.retryEdit()

    expect(getBookForEdit).toHaveBeenLastCalledWith('book-1')
    expect(form.isOpen.value).toBe(true)
    expect(form.focus.value).toBe('porque')
    expect(form.error.value).toBe('')
  })

  it('tells which book and field are opening while the API answers', async () => {
    let answer: (value: never) => void = () => undefined
    vi.mocked(getBookForEdit).mockReturnValueOnce(new Promise((ok) => (answer = ok)))
    const opening = form.openEdit('book-2', { field: 'porque' })

    expect(form.isOpening('book-2', 'porque')).toBe(true)
    expect(form.isOpening('book-2')).toBe(false)
    expect(form.isOpening('book-3', 'porque')).toBe(false)

    answer({ _id: 'book-2' } as never)
    await opening
    expect(form.isOpening('book-2', 'porque')).toBe(false)
  })

  it('forgets the error when the person leaves the screen', async () => {
    vi.mocked(getBookForEdit).mockRejectedValueOnce(new Error('down'))
    await form.openEdit('book-1')
    form.dismissError()
    expect(form.error.value).toBe('')
  })
})
