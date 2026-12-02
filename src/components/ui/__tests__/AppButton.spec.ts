import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountButton = async (props: Record<string, unknown>) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(AppButton, props, () => 'Salvar') })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host.querySelector('button') as HTMLButtonElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AppButton busy', () => {
  it('marks the wait and ignores clicks without leaving the focus', async () => {
    const onClick = vi.fn()
    const button = await mountButton({ busy: true, onClick })
    button.focus()

    button.click()

    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.disabled).toBe(false)
    expect(document.activeElement).toBe(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('keeps a submit button from sending the form while busy', async () => {
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const form = document.createElement('form')
    form.addEventListener('submit', onSubmit)
    const button = await mountButton({ busy: true, type: 'submit' })
    form.append(button)
    document.body.append(form)

    button.click()

    expect(onSubmit).not.toHaveBeenCalled()
    form.remove()
  })

  it('works as a plain button when not busy', async () => {
    const onClick = vi.fn()
    const button = await mountButton({ onClick })

    button.click()

    expect(button.hasAttribute('aria-busy')).toBe(false)
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
