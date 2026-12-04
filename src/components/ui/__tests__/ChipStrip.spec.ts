import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, ref } from 'vue'

import ChipStrip from '@/components/ui/ChipStrip.vue'

const STRIP = { left: 16, right: 304 }
const WIDTH = { client: 288, scroll: 406 }

const mounted: Array<() => void> = []
const settle = () => new Promise((done) => setTimeout(done, 5))

const layout = (chipBox: (chip: HTMLElement) => { left: number; right: number }) => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const box = this.classList.contains('chip-strip') ? STRIP : chipBox(this)
    return { ...box, top: 0, bottom: 44, width: box.right - box.left, height: 44, x: box.left, y: 0 } as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('chip-strip') ? WIDTH.client : 0
  })
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('chip-strip') ? WIDTH.scroll : 0
  })
}

const mountStrip = async (selected: { value: string }) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () =>
      h(ChipStrip, { role: 'group', 'aria-label': 'Mostrar' }, () =>
        ['all', 'no-cover', 'no-synopsis'].map((key) =>
          h('a', { key, 'data-key': key, class: { 'is-selected': selected.value === key } }, key),
        ),
      ),
  })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await settle()
  return host.querySelector('.chip-strip') as HTMLElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  vi.restoreAllMocks()
})

describe('ChipStrip', () => {
  it('fades the end while chips are hidden past it', async () => {
    layout(() => ({ left: 16, right: 100 }))
    const strip = await mountStrip(ref('all'))
    expect(strip.classList.contains('has-more-end')).toBe(true)
    expect(strip.classList.contains('has-more-start')).toBe(false)

    strip.scrollLeft = WIDTH.scroll - WIDTH.client
    strip.dispatchEvent(new Event('scroll'))
    await settle()
    expect(strip.classList.contains('has-more-start')).toBe(true)
    expect(strip.classList.contains('has-more-end')).toBe(false)
  })

  it('scrolls the selected chip into view when it opens', async () => {
    layout((chip) => (chip.dataset.key === 'no-synopsis' ? { left: 290, right: 400 } : { left: 16, right: 100 }))
    const strip = await mountStrip(ref('no-synopsis'))
    expect(strip.scrollLeft).toBe(96)
  })

  it('scrolls the chip that becomes selected into view', async () => {
    layout((chip) => (chip.dataset.key === 'no-synopsis' ? { left: 290, right: 400 } : { left: 16, right: 100 }))
    const selected = ref('all')
    const strip = await mountStrip(selected)
    expect(strip.scrollLeft).toBe(0)

    selected.value = 'no-synopsis'
    await settle()
    expect(strip.scrollLeft).toBe(96)
  })

  it('scrolls to the chip just selected when another one stays selected', async () => {
    layout((chip) => (chip.dataset.key === 'no-synopsis' ? { left: 290, right: 400 } : { left: 16, right: 100 }))
    const chosen = ref(['all'])
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp({
      render: () =>
        h(ChipStrip, null, () =>
          ['all', 'no-cover', 'no-synopsis'].map((key) =>
            h('a', { key, 'data-key': key, class: { 'is-selected': chosen.value.includes(key) } }, key),
          ),
        ),
    })
    app.mount(host)
    mounted.push(() => {
      app.unmount()
      host.remove()
    })
    await settle()
    const strip = host.querySelector('.chip-strip') as HTMLElement
    expect(strip.scrollLeft).toBe(0)

    chosen.value = ['all', 'no-synopsis']
    await settle()
    expect(strip.scrollLeft).toBe(96)
  })

  it('keeps the group role and name it receives', async () => {
    layout(() => ({ left: 16, right: 100 }))
    const strip = await mountStrip(ref('all'))
    expect(strip.getAttribute('role')).toBe('group')
    expect(strip.getAttribute('aria-label')).toBe('Mostrar')
  })
})
