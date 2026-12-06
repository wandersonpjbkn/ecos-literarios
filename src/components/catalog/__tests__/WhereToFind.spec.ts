import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'
import type { Book } from '@/types'

import { unlockScreenAchievement } from '@/composables/achievementSync'

import WhereToFind from '@/components/catalog/WhereToFind.vue'

vi.mock('@/composables/achievementSync', () => ({ unlockScreenAchievement: vi.fn(() => Promise.resolve()) }))

const mounted: Array<() => void> = []

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('WhereToFind', () => {
  it('unlocks Onde encontrar with the book when a link opens', () => {
    const host = document.createElement('div')
    document.body.append(host)
    const book = { id: 'b1', titulo: 'Circe', authors: ['Madeline Miller'] } as unknown as Book
    const app = createApp(WhereToFind, { book })
    setupGlobalComponents(app)
    app.mount(host)
    mounted.push(() => {
      app.unmount()
      host.remove()
    })
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    host.querySelector<HTMLAnchorElement>('.where__link')?.addEventListener('click', (event) => event.preventDefault())
    host.querySelector<HTMLAnchorElement>('.where__link')?.click()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('where_to_find', 'b1')
  })
})
