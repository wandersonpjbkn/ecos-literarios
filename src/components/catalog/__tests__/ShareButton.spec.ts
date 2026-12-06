import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import ShareButton from '@/components/catalog/ShareButton.vue'

const mounted: Array<() => void> = []

const settle = async () => {
  for (let turn = 0; turn < 5; turn++) await nextTick()
}

const mountShare = (phone: boolean) => {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({ matches: phone, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
  )
  const host = document.createElement('div')
  document.body.append(host)
  const shared = vi.fn()
  const app = createApp(ShareButton, { title: 'Circe', path: '/livros/b1', onShared: shared })
  app.use(createPinia())
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  const press = async () => {
    host.querySelector('button')?.click()
    await settle()
  }
  return { shared, press }
}

const stubNavigator = (share: (() => Promise<void>) | undefined, writeText: () => Promise<void>) => {
  Object.defineProperty(navigator, 'share', { configurable: true, value: share })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  vi.restoreAllMocks()
})

describe('ShareButton', () => {
  it('tells it shared when the phone share sheet goes through', async () => {
    stubNavigator(
      () => Promise.resolve(),
      () => Promise.reject(new Error('unused')),
    )
    const { shared, press } = mountShare(true)

    await press()

    expect(shared).toHaveBeenCalledTimes(1)
  })

  it('tells it shared when the link is copied', async () => {
    stubNavigator(undefined, () => Promise.resolve())
    const { shared, press } = mountShare(false)

    await press()

    expect(shared).toHaveBeenCalledTimes(1)
  })

  it('does not tell it shared when the share sheet is closed or the copy fails', async () => {
    stubNavigator(
      () => Promise.reject(new DOMException('closed', 'AbortError')),
      () => Promise.resolve(),
    )
    const phone = mountShare(true)
    await phone.press()

    stubNavigator(undefined, () => Promise.reject(new Error('denied')))
    const desktop = mountShare(false)
    await desktop.press()

    expect(phone.shared).not.toHaveBeenCalled()
    expect(desktop.shared).not.toHaveBeenCalled()
  })
})
