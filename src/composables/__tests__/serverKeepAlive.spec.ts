import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ACTIVE_WITHIN_MS, PING_EVERY_MS, startServerKeepAlive } from '@/composables/serverKeepAlive'
import { pingServer } from '@/composables/useApi'

vi.mock('@/composables/useApi', () => ({ pingServer: vi.fn(() => Promise.resolve()) }))

const MINUTE = 60 * 1000

let visibility: DocumentVisibilityState = 'visible'
let stop: () => void = () => {}

const click = () => document.dispatchEvent(new Event('pointerdown'))
const press = () => document.dispatchEvent(new Event('keydown'))
const wait = (ms: number) => vi.advanceTimersByTime(ms)

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(pingServer).mockClear()
  visibility = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
})

afterEach(() => {
  stop()
  vi.useRealTimers()
})

describe('startServerKeepAlive', () => {
  it('pings every interval while someone clicked recently', () => {
    stop = startServerKeepAlive()
    click()
    wait(PING_EVERY_MS)
    expect(pingServer).toHaveBeenCalledTimes(1)

    click()
    wait(PING_EVERY_MS)
    expect(pingServer).toHaveBeenCalledTimes(2)
  })

  it('counts a key press as activity', () => {
    stop = startServerKeepAlive()
    press()
    wait(PING_EVERY_MS)
    expect(pingServer).toHaveBeenCalledTimes(1)
  })

  it('stops pinging once nobody acted within the window', () => {
    stop = startServerKeepAlive()
    click()
    wait(PING_EVERY_MS)
    wait(PING_EVERY_MS)
    expect(pingServer).toHaveBeenCalledTimes(1)
    expect(2 * PING_EVERY_MS).toBeGreaterThan(ACTIVE_WITHIN_MS)
  })

  it('counts the page opening as activity', () => {
    stop = startServerKeepAlive()
    wait(PING_EVERY_MS)
    expect(pingServer).toHaveBeenCalledTimes(1)
  })

  it('does not ping while the tab is hidden', () => {
    stop = startServerKeepAlive()
    click()
    visibility = 'hidden'
    wait(PING_EVERY_MS)
    expect(pingServer).not.toHaveBeenCalled()
  })

  it('resumes after the person comes back and acts', () => {
    stop = startServerKeepAlive()
    wait(PING_EVERY_MS)
    wait(PING_EVERY_MS)
    wait(PING_EVERY_MS)
    expect(pingServer).toHaveBeenCalledTimes(1)

    wait(5 * MINUTE)
    click()
    wait(5 * MINUTE)
    expect(pingServer).toHaveBeenCalledTimes(2)
  })

  it('stops listening and pinging when stopped', () => {
    stop = startServerKeepAlive()
    stop()
    click()
    wait(3 * PING_EVERY_MS)
    expect(pingServer).not.toHaveBeenCalled()
  })
})
