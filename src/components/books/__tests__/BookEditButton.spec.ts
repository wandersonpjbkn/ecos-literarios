import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import { getBookForEdit } from '@/composables/useApi'
import { useBookForm } from '@/composables/useBookForm'

import BookEditButton from '@/components/books/BookEditButton.vue'

vi.mock('@/composables/useApi', () => ({ getBookForEdit: vi.fn() }))
vi.mock('@/composables/useErrorReporter', () => ({ useErrorReporter: () => ({ captureException: () => undefined }) }))

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountButtons = async (list: Array<InstanceType<typeof BookEditButton>['$props']>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => list.map((props) => h(BookEditButton, props)) })
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return [...host.querySelectorAll('button')]
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  useBookForm().close()
})

describe('BookEditButton', () => {
  it('shows the wait only on the button that was clicked', async () => {
    let answer: (value: never) => void = vi.fn()
    vi.mocked(getBookForEdit).mockReturnValueOnce(new Promise((ok) => (answer = ok)))
    const [top, other, comment] = await mountButtons([
      { bookId: 'book-1', title: 'Dom Casmurro' },
      { bookId: 'book-2', title: 'Circe' },
      { bookId: 'book-1', field: 'porque' },
    ])
    if (!top || !other || !comment) throw new Error('buttons missing')

    top.click()
    await nextTick()

    expect(top.textContent?.trim()).toMatch(/^Abrindo\s/)
    expect(top.getAttribute('aria-busy')).toBe('true')
    expect(other.textContent).toContain('Editar')
    expect(other.hasAttribute('aria-busy')).toBe(false)
    expect(comment.hasAttribute('aria-busy')).toBe(false)

    answer({ _id: 'book-1' } as never)
    await vi.waitFor(() => expect(top.textContent).toContain('Editar'))
    expect(top.hasAttribute('aria-busy')).toBe(false)
  })

  it('sends focus back to itself when the drawer closes after a retry', async () => {
    vi.mocked(getBookForEdit)
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce({ _id: 'book-1' } as never)
    const [button] = await mountButtons([{ bookId: 'book-1', title: 'Dom Casmurro' }])
    if (!button) throw new Error('button missing')

    button.click()
    await vi.waitFor(() => expect(useBookForm().error.value).not.toBe(''))
    await useBookForm().retryEdit()

    expect(useBookForm().returnFocus.value?.()).toBe(button)
  })

  it('keeps the book title for screen readers', async () => {
    const [button] = await mountButtons([{ bookId: 'book-1', title: 'Dom Casmurro' }])
    expect(button?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Editar Dom Casmurro')
  })
})
