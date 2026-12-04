import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import ActionMenu from '@/components/ui/ActionMenu.vue'

const ITEMS = [
  { key: 'quero_ler', label: 'Quero ler', checked: false },
  { key: 'lido', label: 'Lido', checked: true },
]

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountMenu = async (props: Record<string, unknown>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { render: () => null } }],
  })
  const app = createApp({ render: () => h(ActionMenu, { items: ITEMS, ...props }, () => 'Lido') })
  app.use(router)
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return { host, trigger: host.querySelector('button') as HTMLButtonElement }
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('ActionMenu busy', () => {
  it('keeps the menu closed and the focus on the trigger while busy', async () => {
    const { host, trigger } = await mountMenu({ busy: true })
    trigger.focus()

    trigger.click()
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()

    expect(host.querySelector('[role="menu"]')).toBeNull()
    expect(trigger.disabled).toBe(false)
    expect(trigger.getAttribute('aria-busy')).toBe('true')
    expect(document.activeElement).toBe(trigger)
  })

  it('opens when not busy', async () => {
    const { host, trigger } = await mountMenu({})
    trigger.click()
    await nextTick()
    expect(host.querySelector('[role="menu"]')).not.toBeNull()
  })
})
