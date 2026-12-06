import { createHead } from '@unhead/vue/client'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import { unlockScreenAchievement } from '@/composables/achievementSync'

import NotFoundView from '@/views/catalog/NotFoundView.vue'

vi.mock('@/composables/achievementSync', () => ({ unlockScreenAchievement: vi.fn(() => Promise.resolve()) }))

const mounted: Array<() => void> = []

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('NotFoundView', () => {
  it('unlocks Página perdida when the page that does not exist opens', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'catalog-books', component: { render: () => null } },
        { path: '/:path(.*)*', name: 'not-found', component: NotFoundView },
      ],
    })
    await router.push('/nada-aqui')
    const app = createApp(NotFoundView)
    app.use(createPinia())
    app.use(createHead())
    app.use(router)
    setupGlobalComponents(app)
    app.mount(host)
    mounted.push(() => {
      app.unmount()
      host.remove()
    })

    expect(unlockScreenAchievement).toHaveBeenCalledWith('lost_page')
  })
})
