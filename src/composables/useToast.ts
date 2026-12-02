import { readonly, ref } from 'vue'

const DEFAULT_MS = 3500

type Toast = { id: number; text: string; since: number }

const toasts = ref<Toast[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let lastId = 0

const dismiss = (id: number) => {
  clearTimeout(timers.get(id))
  timers.delete(id)
  toasts.value = toasts.value.filter((toast) => toast.id !== id)
}

const show = (text: string, duration = DEFAULT_MS) => {
  const repeated = toasts.value.find((toast) => toast.text === text)
  if (repeated) dismiss(repeated.id)
  lastId += 1
  const id = lastId
  toasts.value = [...toasts.value, { id, text, since: Date.now() }]
  timers.set(
    id,
    setTimeout(() => dismiss(id), duration),
  )
}

const hide = () => {
  timers.forEach((timer) => clearTimeout(timer))
  timers.clear()
  toasts.value = []
}

export const useToast = () => ({ toasts: readonly(toasts), show, dismiss, hide })
