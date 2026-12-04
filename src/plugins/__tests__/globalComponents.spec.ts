import { describe, expect, it } from 'vitest'
import { createApp } from 'vue'

import { globalComponents, setupGlobalComponents } from '@/plugins/globalComponents'

describe('setupGlobalComponents', () => {
  it('registers every component of the list under its own name', () => {
    const app = createApp({ render: () => null })
    setupGlobalComponents(app)
    for (const [name, component] of Object.entries(globalComponents)) {
      expect(app.component(name)).toBe(component)
    }
  })

  it('lists the shared primitives', () => {
    expect(Object.keys(globalComponents).sort()).toEqual([
      'AppButton',
      'AppNotice',
      'BaseIcon',
      'BaseSpinner',
      'EmptyState',
    ])
  })
})
