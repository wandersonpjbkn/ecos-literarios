import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SLOW_AFTER_MS, trackWait, useApiWait } from '@/composables/apiWait'

const { isSlow } = useApiWait()
const done: Array<() => void> = []
const start = () => {
  const finish = trackWait()
  done.push(finish)
  return finish
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  done.splice(0).forEach((finish) => finish())
  vi.useRealTimers()
})

describe('trackWait', () => {
  it('stays quiet before the slow threshold', () => {
    start()
    vi.advanceTimersByTime(SLOW_AFTER_MS - 1)
    expect(isSlow.value).toBe(false)
  })

  it('flags the wait once a call passes the slow threshold', () => {
    start()
    vi.advanceTimersByTime(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(true)
  })

  it('clears the flag when the slow call ends', () => {
    const finish = start()
    vi.advanceTimersByTime(SLOW_AFTER_MS)
    finish()
    expect(isSlow.value).toBe(false)
  })

  it('keeps the flag while another slow call is still waiting', () => {
    const first = start()
    start()
    vi.advanceTimersByTime(SLOW_AFTER_MS)
    first()
    expect(isSlow.value).toBe(true)
  })

  it('never flags a call that ended before the threshold', () => {
    const finish = start()
    vi.advanceTimersByTime(SLOW_AFTER_MS / 2)
    finish()
    vi.advanceTimersByTime(SLOW_AFTER_MS)
    expect(isSlow.value).toBe(false)
  })
})
