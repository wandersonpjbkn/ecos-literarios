import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, reactive } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import ConfirmModal from '@/components/ui/ConfirmModal.vue'

const mounted: Array<() => void> = []

const mountModal = async () => {
  const state = reactive({ loading: false, error: '' })
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({
    render: () => h(ConfirmModal, { modelValue: true, title: 'Mudar o nível?', ...state }),
  })
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await nextTick()
  return state
}

const settle = async () => {
  await nextTick()
  await nextTick()
  await nextTick()
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('ConfirmModal', () => {
  it('leaves the focus on the error when the confirmation fails', async () => {
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined)
    const state = await mountModal()
    state.loading = true
    await settle()

    state.error = 'Não foi possível mudar o nível. Tente de novo.'
    state.loading = false
    await settle()

    expect(document.activeElement).toBe(document.querySelector('.modal-error'))
  })

  it('brings the focus back to the confirm button when it ends without error', async () => {
    const state = await mountModal()
    state.loading = true
    await settle()

    state.loading = false
    await settle()

    expect(document.activeElement?.textContent?.trim()).toBe('Confirmar')
  })
})
