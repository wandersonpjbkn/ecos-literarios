import { useEventListener } from '@vueuse/core'

import { pingServer } from '@/composables/useApi'

export const PING_EVERY_MS = 10 * 60 * 1000
export const ACTIVE_WITHIN_MS = 15 * 60 * 1000

export function startServerKeepAlive(): () => void {
  let actedAt = Date.now()
  const markActivity = () => {
    actedAt = Date.now()
  }

  const timer = setInterval(() => {
    if (document.visibilityState !== 'visible') return
    if (Date.now() - actedAt > ACTIVE_WITHIN_MS) return
    pingServer()
  }, PING_EVERY_MS)

  const stopPointer = useEventListener(document, 'pointerdown', markActivity, { passive: true })
  const stopKey = useEventListener(document, 'keydown', markActivity, { passive: true })

  return () => {
    clearInterval(timer)
    stopPointer()
    stopKey()
  }
}
