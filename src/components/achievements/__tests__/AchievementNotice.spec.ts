import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { AchievementNoticeContent } from '@/data/achievements'
import { setupGlobalComponents } from '@/plugins/globalComponents'

import AchievementNotice from '@/components/achievements/AchievementNotice.vue'

const ONE: AchievementNoticeContent = {
  keys: ['regular_silver'],
  target: 'regular',
  difficulty: 'silver',
  title: 'Conquista de Prata',
  name: 'Frequentador',
  many: false,
  speech: 'Conquista de Prata: Frequentador.',
}

const MANY: AchievementNoticeContent = {
  keys: ['a_copper', 'b_copper', 'c_gold'],
  target: 'a',
  difficulty: 'gold',
  title: '3 conquistas novas',
  name: 'A, B e C',
  many: true,
  speech: '3 conquistas novas: A, B e C.',
}

const mounted: Array<() => void> = []

const mountNotice = async (content: AchievementNoticeContent) => {
  const host = document.createElement('div')
  document.body.append(host)
  const page = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/perfil/conta/conquistas', name: 'account-achievements', component: page },
    ],
  })
  const leave = vi.fn()
  const app = createApp({ render: () => h(AchievementNotice, { content, onLeave: leave }) })
  app.use(router)
  setupGlobalComponents(app)
  app.mount(host)
  await router.isReady()
  await nextTick()
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  return { host, leave, router }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  vi.useRealTimers()
})

describe('AchievementNotice', () => {
  it('shows the color, the name and the medal, and links to the row', async () => {
    const { host } = await mountNotice(ONE)
    const link = host.querySelector('a')

    expect(link?.getAttribute('href')).toBe('/perfil/conta/conquistas#achievement-regular')
    expect(link?.getAttribute('aria-label')).toBe('Conquista de Prata: Frequentador. Ver detalhes em Conquistas')
    expect(host.querySelector('.ach-notice__kind')?.textContent?.trim()).toBe('Conquista de Prata')
    expect(host.querySelector('.ach-notice__name')?.textContent?.trim()).toBe('Frequentador')
    expect(host.querySelector('img.medal')?.getAttribute('src')).toContain('silver')
  })

  it('marks a batch apart from a single medal', async () => {
    const { host } = await mountNotice(MANY)

    expect(host.querySelector('.ach-notice__kind--many')?.textContent?.trim()).toBe('3 conquistas novas')
    expect(host.querySelector('.ach-notice__name--many')?.textContent?.trim()).toBe('A, B e C')
  })

  it('leaves after six seconds, but waits while the pointer or the focus is on it', async () => {
    const { host, leave } = await mountNotice(ONE)
    const link = host.querySelector('a') as HTMLAnchorElement

    vi.advanceTimersByTime(4000)
    link.dispatchEvent(new Event('pointerenter'))
    vi.advanceTimersByTime(10000)
    expect(leave).not.toHaveBeenCalled()

    link.dispatchEvent(new Event('pointerleave'))
    link.dispatchEvent(new FocusEvent('focusin'))
    vi.advanceTimersByTime(10000)
    expect(leave).not.toHaveBeenCalled()

    link.dispatchEvent(new FocusEvent('focusout'))
    vi.advanceTimersByTime(1999)
    expect(leave).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(leave).toHaveBeenCalledTimes(1)
  })

  it('leaves when the person opens it', async () => {
    const { host, leave } = await mountNotice(ONE)

    host.querySelector('a')?.click()
    expect(leave).toHaveBeenCalledTimes(1)
  })
})
