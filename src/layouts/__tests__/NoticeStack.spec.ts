import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'

import { SLOW_AFTER_MS, trackWait } from '@/composables/apiWait'
import { useToast } from '@/composables/useToast'
import { useUpdateNotice } from '@/composables/useUpdateNotice'

import NoticeStack from '@/layouts/NoticeStack.vue'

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

beforeEach(() => {
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.append(host)
  const app = createApp(NoticeStack)
  app.mount(host)
  unmount = () => app.unmount()
})

afterEach(() => {
  finish()
  useToast().hide()
  useUpdateNotice().dismiss()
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
})
