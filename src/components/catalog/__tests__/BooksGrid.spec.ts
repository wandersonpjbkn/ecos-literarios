import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'
import type { Book } from '@/types'

import BooksGrid from '@/components/catalog/BooksGrid.vue'

const mounted: Array<() => void> = []

const book = (id: string): Book => ({ id, titulo: `Livro ${id}`, authors: ['Autora'], porque: 'Porque sim' }) as Book

const mountGrid = async (books: Book[], props: Record<string, unknown> = {}) => {
  const host = document.createElement('div')
  document.body.append(host)
  const page = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'catalog-books', component: page },
      { path: '/livro/:id', name: 'catalog-book-details', component: page },
    ],
  })
  await router.push('/')
  const app = createApp({ render: () => h(BooksGrid, { modelValue: books, ...props }) })
  app.use(createPinia())
  app.use(router)
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  const more = async () => {
    host.querySelector<HTMLButtonElement>('.list-footer__more')?.click()
    await new Promise((settle) => setTimeout(settle, 0))
    await nextTick()
  }
  return { host, more }
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('BooksGrid', () => {
  it('tells when "Ver mais" reached the last book, and not before', async () => {
    const onEnd = vi.fn()
    const { more } = await mountGrid(
      Array.from({ length: 60 }, (_, at) => book(String(at))),
      { onEnd },
    )

    await more()
    expect(onEnd).not.toHaveBeenCalled()
    await more()

    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('tells which book opened and whether it was the eco of the week', async () => {
    const onOpen = vi.fn()
    const books = ['1', '2', '3'].map(book)
    const { host } = await mountGrid(books, { eco: book('eco'), onOpen })

    host.querySelector<HTMLAnchorElement>('.book-card')?.click()
    host.querySelector<HTMLAnchorElement>('.eco-card')?.click()

    expect(onOpen.mock.calls).toEqual([
      [books[0], false],
      [expect.objectContaining({ id: 'eco' }), true],
    ])
  })
})
