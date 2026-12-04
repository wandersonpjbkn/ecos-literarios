import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'

import UserAvatar from '@/components/ui/UserAvatar.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountAvatar = async (props: InstanceType<typeof UserAvatar>['$props']) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(UserAvatar, props) })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host.querySelector('.avatar') as HTMLElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('UserAvatar kind', () => {
  it('marks a club person with the person role', async () => {
    const avatar = await mountAvatar({ alt: 'Ana', kind: 'person' })
    expect(avatar.classList.contains('avatar--person')).toBe(true)
    expect(avatar.classList.contains('avatar--account')).toBe(false)
  })

  it('marks the signed in account with the account role', async () => {
    const avatar = await mountAvatar({ alt: 'Ana', kind: 'account' })
    expect(avatar.classList.contains('avatar--account')).toBe(true)
    expect(avatar.classList.contains('avatar--person')).toBe(false)
  })

  it('takes the size the screen asks for and keeps the large one by default', async () => {
    const small = await mountAvatar({ alt: 'Ana', kind: 'person', size: 'sm' })
    const plain = await mountAvatar({ alt: 'Ana', kind: 'account' })
    expect(small.classList.contains('avatar--sm')).toBe(true)
    expect(plain.classList.contains('avatar--lg')).toBe(true)
  })

  it('shows the initial and stays hidden from screen readers', async () => {
    const avatar = await mountAvatar({ alt: ' ana', kind: 'person' })
    expect(avatar.textContent).toBe('A')
    expect(avatar.getAttribute('aria-hidden')).toBe('true')
  })
})
