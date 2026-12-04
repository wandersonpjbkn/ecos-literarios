import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import AppNotice from '@/components/ui/AppNotice.vue'

const mounted: Array<() => void> = []

const mountNotice = (props: Record<string, unknown>, action?: () => ReturnType<typeof h>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () =>
      h(
        AppNotice,
        { text: 'Não foi possível salvar. Tente de novo.', ...props },
        action ? { default: action } : undefined,
      ),
  })
  setupGlobalComponents(app)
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

  it('shows the action given in place of the retry', () => {
    const notice = mountNotice({}, () => h('button', 'Ver o livro'))
    expect(notice.querySelector('button')?.textContent).toBe('Ver o livro')
  })

  it('offers to close only when the notice can be closed', () => {
    const plain = mountNotice({})
    expect(plain.querySelector('button[aria-label="Fechar o aviso"]')).toBeNull()

    const onDismiss = vi.fn()
    const closable = mountNotice({ dismissible: true, onDismiss })
    closable.querySelector<HTMLButtonElement>('button[aria-label="Fechar o aviso"]')?.click()
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
