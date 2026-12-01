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

    expect(getBookForEdit).toHaveBeenLastCalledWith('book-1', expect.any(AbortSignal))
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
    form.cancelEdit()
    expect(form.error.value).toBe('')
  })

  it('lets the last click win while another book is opening', async () => {
    const answers: Array<(value: never) => void> = []
    vi.mocked(getBookForEdit).mockImplementation(() => new Promise((ok) => answers.push(ok)))
    const first = form.openEdit('book-1')
    const second = form.openEdit('book-2', { field: 'porque' })

    expect(vi.mocked(getBookForEdit).mock.calls[0]?.[1]?.aborted).toBe(true)
    expect(form.isOpening('book-1')).toBe(false)
    expect(form.isOpening('book-2', 'porque')).toBe(true)

    answers[1]?.({ _id: 'book-2' } as never)
    await second
    answers[0]?.({ _id: 'book-1' } as never)
    await first

    expect(form.book.value).toEqual({ _id: 'book-2' })
    expect(form.focus.value).toBe('porque')
    expect(form.isOpening('book-2', 'porque')).toBe(false)
  })

  it('cancels the opening when the person leaves the screen', async () => {
    let answer: (value: never) => void = () => undefined
    vi.mocked(getBookForEdit).mockReturnValueOnce(new Promise((ok) => (answer = ok)))
    const opening = form.openEdit('book-1')

    form.cancelEdit()
    expect(vi.mocked(getBookForEdit).mock.calls[0]?.[1]?.aborted).toBe(true)
    expect(form.isOpening('book-1')).toBe(false)

    answer({ _id: 'book-1' } as never)
    await opening
    expect(form.isOpen.value).toBe(false)
    expect(form.error.value).toBe('')
  })

  it('shows no error for an opening that was replaced', async () => {
    vi.mocked(getBookForEdit).mockImplementationOnce(
      (_id, signal) =>
        new Promise((_ok, fail) =>
          signal?.addEventListener('abort', () => fail(new DOMException('aborted', 'AbortError'))),
        ),
    )
    const first = form.openEdit('book-1')
    form.cancelEdit()
    await first
    expect(form.error.value).toBe('')
  })
})
