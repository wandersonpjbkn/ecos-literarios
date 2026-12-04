import type { App, GlobalComponents } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppNotice from '@/components/ui/AppNotice.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import BaseSpinner from '@/components/ui/BaseSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

export const globalComponents = { AppButton, AppNotice, BaseIcon, BaseSpinner, EmptyState }

type RegisteredComponents = typeof globalComponents

declare module 'vue' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- module augmentation only merges into an interface
  interface GlobalComponents extends RegisteredComponents {}
}

export function setupGlobalComponents(app: App): void {
  const registered: Pick<GlobalComponents, keyof RegisteredComponents> = globalComponents
  for (const [name, component] of Object.entries(registered)) app.component(name, component)
}
