import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, ref } from 'vue'

import ListTabs from '@/components/ui/ListTabs.vue'

const BAR = { left: 16, right: 304 }
const WIDTH = { client: 288, scroll: 420 }
const TABS = [
  { key: 'estante', label: 'Estante', count: 12 },
  { key: 'quero-ler', label: 'Quero ler', count: 3 },
  { key: 'lidos', label: 'Lidos', count: 5 },
  { key: 'favorites', label: 'Favoritos', count: 2 },
]

const mounted: Array<() => void> = []
const settle = () => new Promise((done) => setTimeout(done, 5))

const isBar = (el: HTMLElement) => el.classList.contains('list-tabs__bar')

const layout = () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const box = isBar(this) ? BAR : this.id.endsWith('favorites') ? { left: 300, right: 410 } : { left: 16, right: 100 }
    return { ...box, top: 0, bottom: 48, width: box.right - box.left, height: 48, x: box.left, y: 0 } as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return isBar(this) ? WIDTH.client : 0
  })
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return isBar(this) ? WIDTH.scroll : 0
  })
}

const mountTabs = async (active: { value: string }) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(ListTabs, { tabs: TABS, active: active.value, label: 'Prateleiras' }),
  })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await settle()
  return host.querySelector('.list-tabs__bar') as HTMLElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  vi.restoreAllMocks()
})

describe('ListTabs edges', () => {
  it('fades the end while tabs are hidden past it', async () => {
    layout()
    const bar = await mountTabs(ref('estante'))
    bar.dispatchEvent(new Event('scroll'))
    await settle()
    expect(bar.classList.contains('has-more-end')).toBe(true)
    expect(bar.classList.contains('has-more-start')).toBe(false)
  })

  it('scrolls the active tab into view', async () => {
    layout()
    const bar = await mountTabs(ref('favorites'))
    expect(bar.scrollLeft).toBe(106)
    expect(bar.classList.contains('has-more-start')).toBe(true)
  })
})
