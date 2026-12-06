import { createHead } from '@unhead/vue/client'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import { usePermissionsStore } from '@/stores'

import ClubPanelLayout from '@/layouts/ClubPanelLayout.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountPanel = async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const page = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'admin-books', component: page },
      { path: '/entidades', name: 'admin-entities', component: page },
      { path: '/membros', name: 'admin-members', component: page },
      { path: '/permissoes', name: 'admin-permissions', component: page },
      { path: '/vinculos', name: 'admin-claims', component: page },
      { path: '/conta', name: 'profile-account', component: page },
      { path: '/catalogo', name: 'catalog-books', component: page },
    ],
  })
  const pinia = createPinia()
  setActivePinia(pinia)
  const app = createApp(ClubPanelLayout)
  app.use(pinia)
  app.use(createHead())
  app.use(router)
  setupGlobalComponents(app)
  await router.push('/')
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

describe('ClubPanelLayout', () => {
  it('keeps the focus in the panel when the permissions load after "Tentar de novo"', async () => {
    const host = await mountPanel()
    const permissions = usePermissionsStore()
    permissions.markFailed()
    await nextTick()
    const retryButton = host.querySelector('.app-notice button') as HTMLButtonElement
    retryButton.focus()

    permissions.set({})
    await nextTick()

    expect(document.activeElement).toBe(host.querySelector('main'))
  })
})
