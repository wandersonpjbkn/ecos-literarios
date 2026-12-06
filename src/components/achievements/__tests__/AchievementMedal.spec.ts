import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'

import AchievementMedal from '@/components/achievements/AchievementMedal.vue'

const mounted: Array<() => void> = []
const afterMount = () => new Promise((settle) => setTimeout(settle, 2))

const mountMedal = async (props: InstanceType<typeof AchievementMedal>['$props']) => {
  const host = document.createElement('div')
  document.body.append(host)
  const app = createApp({ render: () => h(AchievementMedal, props) })
  app.mount(host)
  mounted.push(() => {
    app.unmount()
    host.remove()
  })
  await afterMount()
  return host.querySelector('.medal') as HTMLElement
}

afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
})

describe('AchievementMedal', () => {
  it('shows the art of the color for a medal won, named when labelled', async () => {
    const medal = await mountMedal({ difficulty: 'gold', earned: true, label: 'Ouro, ganha' })

    expect(medal.tagName).toBe('IMG')
    expect(medal.getAttribute('src')).toContain('medal-gold')
    expect(medal.getAttribute('alt')).toBe('Ouro, ganha')
    expect(medal.hasAttribute('aria-hidden')).toBe(false)
  })

  it('draws the flat dashed coin for a medal still to win', async () => {
    const medal = await mountMedal({ difficulty: 'silver', earned: false, label: 'Prata, ainda não' })

    expect(medal.tagName).toBe('SPAN')
    expect(medal.classList.contains('medal--empty')).toBe(true)
    expect(medal.getAttribute('role')).toBe('img')
    expect(medal.getAttribute('aria-label')).toBe('Prata, ainda não')
  })

  it('stays out of the reading order without a label', async () => {
    const won = await mountMedal({ difficulty: 'copper', earned: true })
    expect(won.getAttribute('alt')).toBe('')
    expect(won.getAttribute('aria-hidden')).toBe('true')

    const empty = await mountMedal({ difficulty: 'copper', earned: false })
    expect(empty.getAttribute('role')).toBeNull()
    expect(empty.getAttribute('aria-hidden')).toBe('true')
  })

  it('takes the size asked', async () => {
    const medal = await mountMedal({ difficulty: 'copper', earned: true, size: 'sm' })
    expect(medal.classList.contains('medal--sm')).toBe(true)
  })
})
