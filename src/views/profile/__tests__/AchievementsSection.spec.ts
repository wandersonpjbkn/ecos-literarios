import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { setupGlobalComponents } from '@/plugins/globalComponents'
import type { AchievementsView, EarnedMedal } from '@/types'

import { useAchievementsStore, useAuthStore } from '@/stores'

import { reloadAchievements, seeAchievements } from '@/composables/achievementSync'

import AchievementsSection from '@/views/profile/AchievementsSection.vue'

vi.mock('@/composables/achievementSync', () => ({
  reloadAchievements: vi.fn(() => Promise.resolve()),
  seeAchievements: vi.fn(() => Promise.resolve()),
}))

const won = (key: string, family: string, seen: boolean, count = 1): EarnedMedal => ({
  key,
  achievement: key.replace(/_(copper|silver|gold)$/, ''),
  name: key.replace(/_(copper|silver|gold)$/, ''),
  family,
  difficulty: (key.match(/(copper|silver|gold)$/)?.[1] ?? 'copper') as EarnedMedal['difficulty'],
  description: `descrição de ${key}`,
  unlocked_at: '2026-12-05T12:00:00.000Z',
  count,
  seen,
  announced: true,
})

const VIEW: AchievementsView = {
  earned: [
    won('first_visit_copper', 'Chegada e volta', true),
    won('regular_copper', 'Chegada e volta', false),
    won('welcome_back_silver', 'Chegada e volta', true, 2),
    won('jurassic_gold', 'Legado', true),
  ],
  locked: [
    {
      key: 'regular_silver',
      achievement: 'regular',
      name: 'regular',
      family: 'Chegada e volta',
      difficulty: 'silver',
      description: 'descrição de regular_silver',
      value: 12,
      threshold: 30,
    },
    {
      key: 'collector_silver',
      achievement: 'collector',
      name: 'collector',
      family: 'Meta',
      difficulty: 'silver',
      description: 'descrição de collector_silver',
    },
  ],
  hidden: 3,
}

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountSection = async (path = '/perfil/conta/conquistas') => {
  const host = document.createElement('div')
  document.body.append(host)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/perfil/conta/conquistas', name: 'account-achievements', component: { render: () => null } }],
  })
  await router.push(path)
  const app = createApp({ render: () => h(AchievementsSection) })
  app.use(router)
  setupGlobalComponents(app)
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host
}

const text = (host: HTMLElement) => host.textContent?.replace(/\s+/g, ' ') ?? ''

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  vi.mocked(reloadAchievements).mockClear()
  vi.mocked(seeAchievements).mockClear()
  useAuthStore().user = { _id: 'ana', email: 'ana@ecos.test', name: 'Ana', role: 'viewer' }
})

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AchievementsSection', () => {
  it('waits for the achievements of the signed-in person', async () => {
    const host = await mountSection()

    expect(text(host)).toContain('Carregando as conquistas')
    expect(host.querySelector('.ach-family')).toBeNull()
  })

  it('offers to try again when the read failed', async () => {
    useAchievementsStore().markFailed()
    const host = await mountSection()

    expect(text(host)).toContain('Não foi possível abrir suas conquistas. Tente de novo.')
    const retry = [...host.querySelectorAll('button')].find((button) => button.textContent?.includes('Tentar de novo'))
    retry?.click()
    expect(reloadAchievements).toHaveBeenCalledTimes(1)
  })

  it('shows the total, the colors, the hidden count and the families in order', async () => {
    useAchievementsStore().replaceAll('ana', VIEW)
    const host = await mountSection()

    expect(text(host)).toContain('4 de 9 medalhas')
    expect(text(host)).toContain('3 medalhas ocultas ainda não encontradas')
    expect(host.querySelectorAll('.ach-hidden__row .medal--empty')).toHaveLength(3)
    expect([...host.querySelectorAll('.ach-family__title')].map((title) => title.textContent?.trim())).toEqual([
      'Chegada e volta',
      'Meta',
      'Legado',
    ])
    expect(text(host)).toContain('12 de 30')
    expect(text(host)).toContain('2 vezes')
  })

  it('marks the new ones as seen once and keeps them flagged while the section is open', async () => {
    const store = useAchievementsStore()
    store.replaceAll('ana', VIEW)
    vi.mocked(seeAchievements).mockImplementation(async (keys) => store.markSeen(keys))
    const host = await mountSection()
    await nextTick()

    expect(seeAchievements).toHaveBeenCalledTimes(1)
    expect(seeAchievements).toHaveBeenCalledWith(['regular_copper'])
    const regular = host.querySelector('#achievement-regular')
    expect(regular?.querySelector('.app-badge--new')?.textContent?.trim()).toBe('Nova')
    expect(host.querySelectorAll('.app-badge--new')).toHaveLength(1)
  })

  it('names each medal by color and whether it was won', async () => {
    useAchievementsStore().replaceAll('ana', VIEW)
    const host = await mountSection()
    const labels = [...host.querySelectorAll('#achievement-regular [role="img"], #achievement-regular img[alt]')].map(
      (medal) => medal.getAttribute('aria-label') ?? medal.getAttribute('alt'),
    )

    expect(labels).toEqual(['Cobre, ganha', 'Prata, ainda não'])
  })

  it('reads the name of each achievement before its medals', async () => {
    useAchievementsStore().replaceAll('ana', VIEW)
    const host = await mountSection()
    const row = host.querySelector('#achievement-regular')

    expect(row?.textContent?.trim().startsWith('regular')).toBe(true)
    expect(row?.querySelector('ul')?.getAttribute('aria-label')).toBe('Medalhas de regular')
  })

  it('lists the new ones at the top and takes the person to the row', async () => {
    const store = useAchievementsStore()
    store.replaceAll('ana', VIEW)
    vi.mocked(seeAchievements).mockImplementation(async (keys) => store.markSeen(keys))
    const host = await mountSection()
    await nextTick()
    const links = [...host.querySelectorAll<HTMLAnchorElement>('.ach-new a')]

    expect(links.map((link) => link.textContent?.trim())).toEqual(['regular'])
    expect(links[0]?.getAttribute('href')).toBe('#achievement-regular')
    links[0]?.click()
    await nextTick()
    expect(document.activeElement?.id).toBe('achievement-regular')
  })

  it('shows no strip when nothing is new', async () => {
    useAchievementsStore().replaceAll('ana', {
      ...VIEW,
      earned: VIEW.earned.map((medal) => ({ ...medal, seen: true })),
    })
    const host = await mountSection()

    expect(host.querySelector('.ach-new')).toBeNull()
  })

  it('takes the person to the row the notice pointed at', async () => {
    useAchievementsStore().replaceAll('ana', VIEW)
    await mountSection('/perfil/conta/conquistas#achievement-welcome_back')
    await nextTick()

    expect(document.activeElement?.id).toBe('achievement-welcome_back')
  })

  it('turns the sound off on this device', async () => {
    useAchievementsStore().replaceAll('ana', VIEW)
    const host = await mountSection()
    const sound = host.querySelector<HTMLInputElement>('.ach-sound input')

    expect(sound?.checked).toBe(true)
    sound?.click()
    await nextTick()
    expect(localStorage.getItem('achievement-sound')).toBe('off')
  })
})
