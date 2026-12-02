import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { useRouteFocus } from '@/composables/useRouteFocus'

const page = (title: string) => ({
  render: () =>
    h('main', [h('h1', title), h('button', { class: 'action' }, 'Quero ler'), h('input', { 'aria-label': 'Buscar' })]),
})

let host: HTMLElement
let unmount: () => void = () => undefined

const mountApp = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page('Catálogo') },
      { path: '/livro', component: page('O Iluminado') },
    ],
  })
  const App = defineComponent({
    setup() {
      useRouteFocus()
      return () => [h('nav', [h('button', { class: 'menu' }, 'Livro')]), h(RouterView)]
    },
  })
  host = document.createElement('div')
  document.body.append(host)
  const app = createApp(App).use(router)
  await router.push('/')
  app.mount(host)
  await router.isReady()
  unmount = () => app.unmount()
  return router
}

const arrive = async (router: Awaited<ReturnType<typeof mountApp>>, path: string) => {
  await router.push(path)
  await nextTick()
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  unmount()
  host.remove()
  vi.useRealTimers()
})

describe('useRouteFocus', () => {
  it('takes the focus to the page title after a route change', async () => {
    const router = await mountApp()
    await arrive(router, '/livro')
    await vi.advanceTimersByTimeAsync(400)
    expect(document.activeElement?.textContent).toBe('O Iluminado')
  })

  it('leaves the focus on a button the person reached before the title took it', async () => {
    const router = await mountApp()
    await arrive(router, '/livro')
    await vi.advanceTimersByTimeAsync(200)
    host.querySelector<HTMLButtonElement>('.action')?.focus()
    await vi.advanceTimersByTimeAsync(200)
    expect(document.activeElement?.textContent).toBe('Quero ler')
  })

  it('keeps sparing a text field', async () => {
    const router = await mountApp()
    await arrive(router, '/livro')
    host.querySelector<HTMLInputElement>('input')?.focus()
    await vi.advanceTimersByTimeAsync(400)
    expect(document.activeElement?.tagName).toBe('INPUT')
  })

  it('still moves the focus when the menu item that navigated keeps it', async () => {
    const router = await mountApp()
    host.querySelector<HTMLButtonElement>('.menu')?.focus()
    await arrive(router, '/livro')
    await vi.advanceTimersByTimeAsync(400)
    expect(document.activeElement?.textContent).toBe('O Iluminado')
  })
})
