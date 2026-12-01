import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'

import { SLOW_AFTER_MS, trackWait } from '@/composables/apiWait'
import { useToast } from '@/composables/useToast'

import AppToast from '@/layouts/AppToast.vue'

const WAIT_TEXT = 'Ainda carregando. Pode levar até um minuto.'

let host: HTMLElement
let unmount: () => void = () => undefined
let finish: () => void = () => undefined

const FRAMES_MS = 100

const shown = async () => {
  await nextTick()
  await vi.advanceTimersByTimeAsync(FRAMES_MS)
  await nextTick()
  return host.querySelector('.app-toast__box')?.textContent?.trim() ?? ''
}

beforeEach(() => {
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.append(host)
  const app = createApp(AppToast)
  app.mount(host)
  unmount = () => app.unmount()
})

afterEach(() => {
  finish()
  useToast().hide()
  unmount()
  host.remove()
  vi.useRealTimers()
})

describe('AppToast', () => {
  it('shows the long wait line once a call passes the threshold', async () => {
    finish = trackWait()
    expect(await shown()).toBe('')
    vi.advanceTimersByTime(SLOW_AFTER_MS)
    expect(await shown()).toBe(WAIT_TEXT)
    finish()
    expect(await shown()).toBe('')
  })

  it('lets a toast message take the slot and brings the wait line back after it', async () => {
    finish = trackWait()
    vi.advanceTimersByTime(SLOW_AFTER_MS)
    useToast().show('Renomeado.', 1000)
    expect(await shown()).toBe('Renomeado.')
    vi.advanceTimersByTime(1000)
    expect(await shown()).toBe(WAIT_TEXT)
  })
})
