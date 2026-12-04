import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'

import { setupGlobalComponents } from '@/plugins/globalComponents'

import SearchBar from '@/components/ui/SearchBar.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountSearch = async (props: Record<string, unknown>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(SearchBar, { suggestions: [], total: 12, ...props }) })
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

describe('SearchBar count', () => {
  it('shows the filtered count over the total while searching', async () => {
    const host = await mountSearch({ modelValue: 'tolkien', filtered: 3 })

    expect(host.querySelector('.search__count')?.textContent).toBe('3 de 12')
  })

  it('has no count when the screen does not pass the filtered number', async () => {
    const host = await mountSearch({ modelValue: 'tolkien' })

    expect(host.querySelector('.search__count')).toBeNull()
  })

  it('has no count while the search is empty', async () => {
    const host = await mountSearch({ modelValue: '', filtered: 12 })

    expect(host.querySelector('.search__count')).toBeNull()
  })
})
