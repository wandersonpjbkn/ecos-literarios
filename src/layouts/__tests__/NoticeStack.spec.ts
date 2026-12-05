import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick, reactive } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { noticeGroups } from '@/data/achievements'
import { setupGlobalComponents } from '@/plugins/globalComponents'
import type { EarnedMedal } from '@/types'

import { useAchievementNotices } from '@/composables/achievementNotices'
import { playAchievementSound } from '@/composables/achievementSound'
import { unlockScreenAchievement } from '@/composables/achievementSync'
import { SLOW_AFTER_MS, trackWait } from '@/composables/apiWait'
import { useToast } from '@/composables/useToast'
import { useUpdateNotice } from '@/composables/useUpdateNotice'

import NoticeStack from '@/layouts/NoticeStack.vue'

const catalog = vi.hoisted(() => ({
  books: null as unknown as { error: string | null; savedAt: number },
  fetchBooks: () => undefined,
}))
vi.mock('@/stores', () => ({ useBooksStore: () => catalog.books }))
vi.mock('@/composables/achievementSound', () => ({ playAchievementSound: vi.fn() }))
vi.mock('@/composables/achievementSync', () => ({ unlockScreenAchievement: vi.fn(() => Promise.resolve()) }))

const won = (achievement: string, difficulty: EarnedMedal['difficulty'], name: string): EarnedMedal => ({
  key: `${achievement}_${difficulty}`,
  achievement,
  name,
  family: 'Chegada e volta',
  difficulty,
  description: name,
  unlocked_at: '2026-12-05T12:00:00.000Z',
  count: 1,
  seen: false,
  announced: false,
})

const EARNED = [won('first_visit', 'copper', 'Primeira página'), won('regular', 'silver', 'Frequentador')]
const batch = (keys: string[]) => noticeGroups(EARNED, keys)
vi.mock('@/composables/useApi', () => ({ useApi: () => ({ fetchBooks: () => catalog.fetchBooks() }) }))

const OFFLINE_TEXT = 'Você está sem internet. Os livros continuam visíveis, mas não é possível adicionar nem alterar.'
const WAIT_TEXT = 'Ainda carregando. Pode levar até um minuto.'
const UPDATE_TEXT = 'Tem uma versão nova da plataforma'
const FRAMES_MS = 100

let host: HTMLElement
let unmount: () => void = () => undefined
let finish: () => void = () => undefined

const settle = async () => {
  await nextTick()
  await vi.advanceTimersByTimeAsync(FRAMES_MS)
  await nextTick()
}
const items = async () => {
  await settle()
  return [...host.querySelectorAll('.notice-stack__item')].map(
    (el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  )
}
const spoken = async () => {
  await settle()
  return host.querySelector('[aria-live="polite"]')?.textContent?.trim() ?? ''
}

const buttonTexts = () =>
  [...host.querySelectorAll('.notice-stack__item button')].map((button) => button.textContent?.trim() ?? '')

const setOnline = (online: boolean) => {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online })
  window.dispatchEvent(new Event(online ? 'online' : 'offline'))
}

beforeEach(() => {
  catalog.books = reactive({ error: null, savedAt: 0 })
  catalog.fetchBooks = vi.fn()
  setOnline(true)
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.append(host)
  vi.mocked(playAchievementSound).mockClear()
  vi.mocked(unlockScreenAchievement).mockClear()
  const app = createApp(NoticeStack)
  app.use(
    createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { render: () => null } },
        { path: '/perfil/conta/conquistas', name: 'account-achievements', component: { render: () => null } },
      ],
    }),
  )
  setupGlobalComponents(app)
  app.mount(host)
  unmount = () => app.unmount()
})

afterEach(() => {
  finish()
  useToast().hide()
  useUpdateNotice().dismiss()
  useAchievementNotices().clear()
  unmount()
  host.remove()
  vi.useRealTimers()
})

describe('NoticeStack', () => {
  it('puts the newest notice on top', async () => {
    useToast().show('Nome salvo.', 60000)
    await vi.advanceTimersByTimeAsync(1000)
    finish = trackWait()
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS)
    expect(await items()).toEqual([WAIT_TEXT, 'Nome salvo.'])
  })

  it('unlocks Paciência when the wait notice shows, and not before', async () => {
    finish = trackWait()
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS - 1)
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)

    expect(unlockScreenAchievement).toHaveBeenCalledWith('patience')
  })

  it('keeps both toasts when the texts differ and one when they repeat', async () => {
    useToast().show('Nome salvo.')
    await vi.advanceTimersByTimeAsync(10)
    useToast().show('Link copiado.')
    await vi.advanceTimersByTimeAsync(10)
    useToast().show('Link copiado.')
    expect(await items()).toEqual(['Link copiado.', 'Nome salvo.'])
  })

  it('shows at most three and lets the oldest toast go first', async () => {
    useUpdateNotice().show()
    for (const text of ['Um.', 'Dois.', 'Três.']) {
      await vi.advanceTimersByTimeAsync(10)
      useToast().show(text, 60000)
    }
    expect(await items()).toEqual(['Três.', 'Dois.', expect.stringContaining(UPDATE_TEXT)])
  })

  it('keeps the update notice until the person closes it', async () => {
    useUpdateNotice().show()
    await vi.advanceTimersByTimeAsync(60000)
    expect(await items()).toEqual([expect.stringContaining(UPDATE_TEXT)])
    host.querySelector<HTMLButtonElement>('button[aria-label="Fechar"]')?.click()
    expect(await items()).toEqual([])
  })

  it('announces through one region that is always there', async () => {
    const region = host.querySelector('[aria-live="polite"]')
    expect(region).not.toBeNull()
    useToast().show('Nome salvo.')
    expect(await spoken()).toBe('Nome salvo.')
    expect(host.querySelector('[aria-live="polite"]')).toBe(region)
  })

  it('lets a toast leave on its own', async () => {
    useToast().show('Nome salvo.', 1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await items()).toEqual([])
  })

  it('stays quiet when the newest notice leaves', async () => {
    useToast().show('Nome salvo.', 60000)
    await vi.advanceTimersByTimeAsync(10)
    useToast().show('Link copiado.', 1000)
    expect(await spoken()).toBe('Link copiado.')
    await vi.advanceTimersByTimeAsync(1000)
    expect(await spoken()).not.toBe('Nome salvo.')
  })

  it('announces a repeated toast again', async () => {
    const region = host.querySelector('[aria-live="polite"]') as HTMLElement
    useToast().show('Nome salvo.')
    expect(await spoken()).toBe('Nome salvo.')
    const changes: string[] = []
    const watcher = new MutationObserver(() => changes.push(region.textContent ?? ''))
    watcher.observe(region, { childList: true, characterData: true, subtree: true })
    await vi.advanceTimersByTimeAsync(10)
    useToast().show('Nome salvo.')
    expect(await spoken()).toBe('Nome salvo.')
    watcher.disconnect()
    expect(changes.length).toBeGreaterThan(0)
  })

  it('explains on any screen why writing is off without internet, and leaves when it comes back', async () => {
    setOnline(false)
    expect(await items()).toEqual([OFFLINE_TEXT])
    expect(await spoken()).toBe(OFFLINE_TEXT)
    expect(buttonTexts()).not.toContain('Tentar de novo')
    setOnline(true)
    expect(await items()).toEqual([])
  })

  it('offers to try again when the platform is down', async () => {
    catalog.books.error = 'down'
    const [text] = await items()
    expect(text).toContain('A plataforma está fora do ar agora.')
    expect(text).toContain('não é possível adicionar nem alterar')
    const retry = [...host.querySelectorAll<HTMLButtonElement>('.notice-stack__item button')].find(
      (button) => button.textContent?.trim() === 'Tentar de novo',
    )
    expect(retry).toBeDefined()
    retry?.click()
    expect(catalog.fetchBooks).toHaveBeenCalledTimes(1)
  })

  it('lets the person close the catalog notice and brings it back when the state changes', async () => {
    setOnline(false)
    expect(await items()).toEqual([OFFLINE_TEXT])
    host.querySelector<HTMLButtonElement>('button[aria-label="Fechar o aviso"]')?.click()
    expect(await items()).toEqual([])
    setOnline(true)
    catalog.books.error = 'down'
    const [text] = await items()
    expect(text).toContain('A plataforma está fora do ar agora.')
    host.querySelector<HTMLButtonElement>('button[aria-label="Fechar o aviso"]')?.click()
    expect(await items()).toEqual([])
    catalog.books.error = null
    setOnline(false)
    expect(await items()).toEqual([OFFLINE_TEXT])
    host.querySelector<HTMLButtonElement>('button[aria-label="Fechar o aviso"]')?.click()
    setOnline(true)
    expect(await items()).toEqual([])
    setOnline(false)
    expect(await items()).toEqual([OFFLINE_TEXT])
  })

  it('keeps the newest toast when three fixed notices are up', async () => {
    setOnline(false)
    useUpdateNotice().show()
    finish = trackWait()
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS + 10)
    useToast().show('Link copiado.', 60000)
    expect(await items()).toContain('Link copiado.')
  })

  it('does not speak the catalog notice twice', async () => {
    setOnline(false)
    await items()
    expect(host.querySelectorAll('.notice-stack__item [role]')).toHaveLength(0)
    expect(host.querySelector('.notice-stack__item[role]')).toBeNull()
  })

  it('shows one notice per achievement of a batch and lets the batch go when they leave', async () => {
    useAchievementNotices().show(batch(['first_visit_copper', 'regular_silver']))

    await settle()
    expect([...host.querySelectorAll('.ach-notice__name')].map((name) => name.textContent?.trim())).toEqual([
      'Primeira página',
      'Frequentador',
    ])

    await vi.advanceTimersByTimeAsync(6000)
    expect(await items()).toEqual([])
    expect(useAchievementNotices().notices.value).toEqual([])
  })

  it('keeps the other notice of a batch when the person opens one', async () => {
    useAchievementNotices().show(batch(['first_visit_copper', 'regular_silver']))
    await settle()

    host.querySelector<HTMLAnchorElement>('.ach-notice')?.click()
    await settle()
    expect([...host.querySelectorAll('.ach-notice__name')].map((name) => name.textContent?.trim())).toEqual([
      'Frequentador',
    ])
    expect(useAchievementNotices().notices.value).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(6000)
    await settle()
    expect(useAchievementNotices().notices.value).toEqual([])
  })

  it('reads every notice that arrived together, not only the newest', async () => {
    useAchievementNotices().show(batch(['first_visit_copper', 'regular_silver']))

    expect(await spoken()).toBe('Conquista de Cobre: Primeira página. Conquista de Prata: Frequentador.')
  })

  it('lets the toasts go before a medal notice when there is no room', async () => {
    useToast().show('Um.', 60000)
    await vi.advanceTimersByTimeAsync(1000)
    useToast().show('Dois.', 60000)
    await vi.advanceTimersByTimeAsync(1000)
    useToast().show('Três.', 60000)
    useAchievementNotices().show(batch(['first_visit_copper', 'regular_silver']))

    const shown = await items()
    expect(shown.filter((text) => text.startsWith('Conquista'))).toHaveLength(2)
    expect(shown.filter((text) => text.endsWith('.'))).toEqual(['Três.'])
  })

  it('plays the sound once for each batch', async () => {
    useAchievementNotices().show(batch(['first_visit_copper', 'regular_silver']))
    await settle()
    useToast().show('Nome salvo.')
    await settle()

    expect(playAchievementSound).toHaveBeenCalledTimes(1)
  })

  it('reads two toasts that arrive together', async () => {
    useToast().show('Nome salvo.')
    useToast().show('Link copiado.')

    expect(await spoken()).toBe('Nome salvo. Link copiado.')
  })
})
