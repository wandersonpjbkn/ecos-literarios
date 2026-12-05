import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import { tapLogo } from '@/composables/screenAchievements'

import AppSidebar from '@/layouts/AppSidebar.vue'

vi.mock('@/composables/screenAchievements', () => ({ tapLogo: vi.fn() }))

const mounted: Array<() => void> = []

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AppSidebar', () => {
  it('counts a tap on the logo toward Toque no logo, like the header logo', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const page = { render: () => null }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: ['catalog-books', 'profile-books', 'admin-books', 'auth-login', 'profile-account'].map((name, at) => ({
        path: at === 0 ? '/' : `/${name}`,
        name,
        component: page,
      })),
    })
    await router.push('/')
    const app = createApp(AppSidebar)
    app.use(createPinia())
    app.use(router)
    setupGlobalComponents(app)
    app.mount(host)
    mounted.push(() => {
      app.unmount()
      host.remove()
    })

    host.querySelector<HTMLAnchorElement>('.app-sidebar__logo')?.click()

    expect(tapLogo).toHaveBeenCalledTimes(1)
  })
})
