import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { tapLogo } from '@/composables/screenAchievements'

import BrandLogo from '@/layouts/BrandLogo.vue'

vi.mock('@/composables/screenAchievements', () => ({ tapLogo: vi.fn() }))

const mounted: Array<() => void> = []

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('BrandLogo', () => {
  it('counts each tap toward Toque no logo and still leads to the catalog', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'catalog-books', component: { render: () => null } },
        { path: '/outra', name: 'other', component: { render: () => null } },
      ],
    })
    await router.push('/outra')
    const app = createApp(BrandLogo)
    app.use(router)
    app.mount(host)
    mounted.push(() => {
      app.unmount()
      host.remove()
    })

    host.querySelector('a')?.click()
    await router.isReady()
    await new Promise((settle) => setTimeout(settle, 0))

    expect(tapLogo).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.name).toBe('catalog-books')
  })
})
