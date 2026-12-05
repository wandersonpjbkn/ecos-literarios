import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'
import type { Book } from '@/types'

import BooksGrid from '@/components/catalog/BooksGrid.vue'

const mounted: Array<() => void> = []

const book = (id: string): Book => ({ id, titulo: `Livro ${id}`, authors: ['Autora'], porque: 'Porque sim' }) as Book

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('BooksGrid', () => {
  it('tells which book opened and whether it was the eco of the week', async () => {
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
    const onOpen = vi.fn()
    const books = ['1', '2', '3'].map(book)
    const app = createApp({
      render: () => h(BooksGrid, { modelValue: books, eco: book('eco'), onOpen }),
    })
    app.use(createPinia())
    app.use(router)
    setupGlobalComponents(app)
    app.mount(host)
    mounted.push(() => {
      app.unmount()
      host.remove()
    })

    host.querySelector<HTMLAnchorElement>('.book-card')?.click()
    host.querySelector<HTMLAnchorElement>('.eco-card')?.click()

    expect(onOpen.mock.calls).toEqual([
      [books[0], false],
      [expect.objectContaining({ id: 'eco' }), true],
    ])
  })
})
