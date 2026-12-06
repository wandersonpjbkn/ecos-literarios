import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import AppNotice from '@/components/ui/AppNotice.vue'

const mounted: Array<() => void> = []

const mountRender = (render: () => ReturnType<typeof h>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render })
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  return host
}

const mountNotice = (props: Record<string, unknown>, action?: () => ReturnType<typeof h>) =>
  mountRender(() =>
    h(
      AppNotice,
      { text: 'Não foi possível salvar. Tente de novo.', ...props },
      action ? { default: action } : undefined,
    ),
  ).querySelector('.app-notice') as HTMLElement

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

  describe('when it leaves with the focus inside', () => {
    const mountInSection = (props: Record<string, unknown> = {}) => {
      const shown = ref(true)
      const host = mountRender(() =>
        h('section', { class: 'region' }, [
          shown.value ? h(AppNotice, { text: 'Não foi possível abrir. Tente de novo.', retry: true, ...props }) : null,
          h('button', { class: 'next' }, 'Depois'),
        ]),
      )
      const region = host.querySelector('.region') as HTMLElement
      const retryButton = host.querySelector('.app-notice button') as HTMLButtonElement
      const leave = async () => {
        shown.value = false
        await nextTick()
      }
      return { region, retryButton, leave, next: host.querySelector('.next') as HTMLButtonElement }
    }

    it('hands the focus to its parent instead of dropping it on the body', async () => {
      const { region, retryButton, leave } = mountInSection()
      retryButton.focus()

      await leave()

      expect(document.activeElement).toBe(region)
      expect(region.getAttribute('tabindex')).toBe('-1')
    })

    it('gives the parent back its own tabindex once the focus moves on', async () => {
      const { region, retryButton, leave, next } = mountInSection()
      retryButton.focus()
      await leave()

      next.focus()

      expect(region.hasAttribute('tabindex')).toBe(false)
    })

    it('keeps a tabindex the parent already had', async () => {
      const { region, retryButton, leave, next } = mountInSection()
      region.setAttribute('tabindex', '0')
      retryButton.focus()
      await leave()

      next.focus()

      expect(region.getAttribute('tabindex')).toBe('0')
    })

    it('hands the focus where the caller says when the parent leaves too', async () => {
      const target = document.createElement('main')
      document.body.append(target)
      mounted.push(() => target.remove())
      const { retryButton, leave } = mountInSection({ returnFocus: () => target })
      retryButton.focus()

      await leave()

      expect(document.activeElement).toBe(target)
    })

    it('does not move a focus that was elsewhere', async () => {
      const { leave, next } = mountInSection()
      next.focus()

      await leave()

      expect(document.activeElement).toBe(next)
    })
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
