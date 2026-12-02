import { readonly, ref } from 'vue'

export const UPDATE_TEXT = 'Tem uma versão nova da plataforma'

const isVisible = ref(false)
const since = ref(0)

const show = () => {
  if (!isVisible.value) since.value = Date.now()
  isVisible.value = true
}

const dismiss = () => {
  isVisible.value = false
}

const reload = () => window.location.reload()

const listen = (): (() => void) => {
  if (!('serviceWorker' in navigator)) return () => undefined
  navigator.serviceWorker.addEventListener('controllerchange', show)
  return () => navigator.serviceWorker.removeEventListener('controllerchange', show)
}

export const useUpdateNotice = () => ({
  isVisible: readonly(isVisible),
  since: readonly(since),
  show,
  dismiss,
  reload,
  listen,
})
