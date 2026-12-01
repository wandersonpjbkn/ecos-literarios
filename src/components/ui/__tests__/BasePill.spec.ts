import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h } from 'vue'

import BasePill from '@/components/ui/BasePill.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountPill = async (props: Record<string, unknown>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(BasePill, { as: 'button', type: 'button', ...props }, () => 'Quero ler') })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host.querySelector('button') as HTMLButtonElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('BasePill busy', () => {
  it('shows a spinner hidden from screen readers and holds clicks', async () => {
    const onClick = vi.fn()
    const pill = await mountPill({ busy: true, onClick })

    pill.click()

    expect(pill.querySelector('.pill__spinner')?.getAttribute('aria-hidden')).toBe('true')
    expect(pill.getAttribute('aria-busy')).toBe('true')
    expect(pill.getAttribute('aria-disabled')).toBe('true')
    expect(pill.disabled).toBe(false)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('has no spinner when not busy', async () => {
    const pill = await mountPill({})
    expect(pill.querySelector('.pill__spinner')).toBeNull()
    expect(pill.hasAttribute('aria-busy')).toBe(false)
  })
})
