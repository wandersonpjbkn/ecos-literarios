import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h } from 'vue'

import AppNotice from '@/components/ui/AppNotice.vue'

const mounted: Array<() => void> = []

const mountNotice = (props: Record<string, unknown>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(AppNotice, { text: 'Não foi possível salvar. Tente de novo.', ...props }) })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  return host.querySelector('.app-notice') as HTMLElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AppNotice', () => {
  it('scrolls to itself and takes the focus when asked', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined)
    const notice = mountNotice({ takeFocus: true, retry: true })

    expect(notice.getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(notice)
    expect(scroll).toHaveBeenCalledWith({ block: 'center' })
  })

  it('leaves the focus where it is by default', () => {
    const before = document.activeElement
    const notice = mountNotice({})

    expect(notice.hasAttribute('tabindex')).toBe(false)
    expect(document.activeElement).toBe(before)
  })
})
