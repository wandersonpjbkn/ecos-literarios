import { createPinia } from 'pinia'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import AreaSections, { type AreaGroup } from '@/layouts/AreaSections.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountSections = async (groups: AreaGroup[]) => {
  const host = document.createElement('div')
  document.body.append(host)
  const page = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'you', component: page },
      { path: '/conquistas', name: 'achievements', component: page },
    ],
  })
  const app = createApp({ render: () => h(AreaSections, { navLabel: 'Seções da conta', groups }) })
  app.use(createPinia())
  app.use(router)
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AreaSections badge', () => {
  it('shows the count of new items on the link that has one, and nothing on the others', async () => {
    const host = await mountSections([
      {
        title: 'Conta',
        links: [
          { name: 'you', label: 'Perfil' },
          { name: 'achievements', label: 'Conquistas', badge: 2 },
        ],
      },
    ])
    const links = [...host.querySelectorAll('.panel-nav__link')]

    expect(links[0]?.querySelector('.app-badge')).toBeNull()
    expect(links[1]?.querySelector('.app-badge--new')?.textContent?.trim()).toBe('2 novas')
  })

  it('says a single new item in the singular and hides a zero', async () => {
    const host = await mountSections([
      {
        title: 'Conta',
        links: [
          { name: 'you', label: 'Perfil', badge: 0 },
          { name: 'achievements', label: 'Conquistas', badge: 1 },
        ],
      },
    ])
    const links = [...host.querySelectorAll('.panel-nav__link')]

    expect(links[0]?.querySelector('.app-badge')).toBeNull()
    expect(links[1]?.querySelector('.app-badge')?.textContent?.trim()).toBe('1 nova')
  })
})
