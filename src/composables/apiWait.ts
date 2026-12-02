import { readonly, ref } from 'vue'

export const SLOW_AFTER_MS = 10 * 1000
export const GIVE_UP_AFTER_MS = 90 * 1000

const isSlow = ref(false)
const slowCalls = new Set<symbol>()

export const trackWait = (): (() => void) => {
  const call = Symbol('call')
  const timer = setTimeout(() => {
    slowCalls.add(call)
    isSlow.value = true
  }, SLOW_AFTER_MS)

  return () => {
    clearTimeout(timer)
    slowCalls.delete(call)
    isSlow.value = slowCalls.size > 0
  }
}

export const useApiWait = () => ({ isSlow: readonly(isSlow) })
