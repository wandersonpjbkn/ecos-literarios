import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'

import AppBadge from '@/components/ui/AppBadge.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountBadge = async (props: InstanceType<typeof AppBadge>['$props']) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(AppBadge, props, () => 'Nova') })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host.querySelector('.app-badge') as HTMLElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AppBadge tone', () => {
  it('keeps tag as the default and marks something new with its own tone', async () => {
    expect((await mountBadge({})).classList.contains('app-badge--tag')).toBe(true)
    expect((await mountBadge({ tone: 'new' })).classList.contains('app-badge--new')).toBe(true)
  })
})
