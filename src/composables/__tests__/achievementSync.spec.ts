import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import type { AchievementsView, AuthUser, EarnedMedal, LockedMedal } from '@/types'

import { useAchievementsStore, useAuthStore } from '@/stores'

import { useAchievementNotices } from '@/composables/achievementNotices'
import {
  reloadAchievements,
  seeAchievements,
  startAchievementSync,
  unlockScreenAchievement,
} from '@/composables/achievementSync'
import {
  getMyAchievements,
  markAchievementsAnnounced,
  markAchievementsSeen,
  unlockAchievement,
} from '@/composables/useApi'
import { useErrorReporter } from '@/composables/useErrorReporter'

vi.mock('@/composables/useApi', () => ({
  getMyAchievements: vi.fn(),
  unlockAchievement: vi.fn(),
  markAchievementsSeen: vi.fn(),
  markAchievementsAnnounced: vi.fn(),
}))
const captureException = vi.fn()
vi.mock('@/composables/useErrorReporter', () => ({ useErrorReporter: () => ({ captureException }) }))

const person = (id: string): AuthUser => ({ _id: id, email: `${id}@ecos.test`, name: id, role: 'viewer' })

const medal = (key: string, seen = false, announced = true, count = 1): EarnedMedal => ({
  key,
  achievement: key.replace(/_(copper|silver|gold)$/, ''),
  name: key,
  family: 'Chegada e volta',
  difficulty: 'copper',
  description: key,
  unlocked_at: '2026-12-05T12:00:00.000Z',
  count,
  seen,
  announced,
})

const view = (earned: EarnedMedal[] = [], hidden = 10): AchievementsView => ({ earned, locked: [], hidden })

const deferred = () => {
  let resolve: (value: AchievementsView) => void = () => undefined
  const promise = new Promise<AchievementsView>((ok) => (resolve = ok))
  return { promise, resolve }
}

const settle = async () => {
  for (let step = 0; step < 5; step++) await Promise.resolve()
  await nextTick()
}

let stop: () => void = () => undefined

beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(getMyAchievements).mockReset().mockResolvedValue(view())
  vi.mocked(unlockAchievement).mockReset().mockResolvedValue({ earned: [] })
  vi.mocked(markAchievementsSeen).mockReset().mockResolvedValue({ seen: 0 })
  vi.mocked(markAchievementsAnnounced).mockReset().mockResolvedValue({ announced: 0 })
  captureException.mockReset()
  useAchievementNotices().clear()
})

afterEach(() => {
  stop()
})

describe('startAchievementSync', () => {
  it('reads the achievements when someone signs in and forgets them on sign out', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    vi.mocked(getMyAchievements).mockResolvedValueOnce(view([medal('first_visit_copper')], 9))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()

    expect(store.loadedFor).toBe('ana')
    expect(store.earned.map(({ key }) => key)).toEqual(['first_visit_copper'])
    expect(store.hidden).toBe(9)

    auth.user = null
    await settle()

    expect(store.loadedFor).toBeNull()
    expect(store.earned).toEqual([])
  })

  it('drops an answer that arrives after the person changed', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    const slow = deferred()
    const next = deferred()
    vi.mocked(getMyAchievements).mockReturnValueOnce(slow.promise).mockReturnValueOnce(next.promise)

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    auth.user = person('bia')
    await settle()
    slow.resolve(view([medal('first_visit_copper')]))
    await settle()

    expect(store.loadedFor).toBeNull()
    expect(store.earned).toEqual([])

    next.resolve(view([medal('regular_copper')]))
    await settle()

    expect(store.loadedFor).toBe('bia')
    expect(store.earned.map(({ key }) => key)).toEqual(['regular_copper'])
  })

  it('reads once more after the current read when an action asks during it', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    const first = deferred()
    vi.mocked(getMyAchievements)
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(view([medal('first_echo_copper')]))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    const reload = reloadAchievements()
    reloadAchievements()

    expect(getMyAchievements).toHaveBeenCalledTimes(1)
    first.resolve(view())
    await reload

    expect(getMyAchievements).toHaveBeenCalledTimes(2)
    expect(store.earned.map(({ key }) => key)).toEqual(['first_echo_copper'])
  })

  it('marks the read as failed and reports it, without throwing to the action', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    vi.mocked(getMyAchievements).mockRejectedValue(new Error('down'))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    await expect(reloadAchievements()).resolves.toBeUndefined()

    expect(store.failed).toBe(true)
    expect(captureException).toHaveBeenCalledWith(expect.any(Error), { context: 'achievementSync.load' })
  })

  it('keeps what was already read when a later read fails, and still reports it', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    vi.mocked(getMyAchievements)
      .mockResolvedValueOnce(view([medal('first_visit_copper')]))
      .mockRejectedValueOnce(new Error('down'))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    await reloadAchievements()

    expect(store.failed).toBe(false)
    expect(store.loadedFor).toBe('ana')
    expect(store.earned.map(({ key }) => key)).toEqual(['first_visit_copper'])
    expect(captureException).toHaveBeenCalledWith(expect.any(Error), { context: 'achievementSync.load' })
  })

  it('does nothing when no sync is running', async () => {
    await expect(reloadAchievements()).resolves.toBeUndefined()
    expect(getMyAchievements).not.toHaveBeenCalled()
  })
})

describe('unlockScreenAchievement', () => {
  it('reads the achievements again only when the screen use earned a medal', async () => {
    const auth = useAuthStore()
    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()

    await unlockScreenAchievement('where_to_find', 'book-1')
    expect(unlockAchievement).toHaveBeenLastCalledWith('where_to_find', 'book-1')
    expect(getMyAchievements).toHaveBeenCalledTimes(1)

    vi.mocked(unlockAchievement).mockResolvedValueOnce({ earned: [medal('lost_page_silver')] })
    await unlockScreenAchievement('lost_page')
    expect(getMyAchievements).toHaveBeenCalledTimes(2)
  })

  it('stays quiet for someone signed out and reports a failure without throwing', async () => {
    await unlockScreenAchievement('lost_page')
    expect(unlockAchievement).not.toHaveBeenCalled()

    useAuthStore().user = person('ana')
    vi.mocked(unlockAchievement).mockRejectedValueOnce(new Error('down'))
    await expect(unlockScreenAchievement('lost_page')).resolves.toBeUndefined()
    expect(captureException).toHaveBeenCalledWith(expect.any(Error), { context: 'achievementSync.unlock' })
  })
})

describe('unlockScreenAchievement guard', () => {
  const locked = (key: string): LockedMedal => ({ ...medal(key), threshold: 10, value: 1 })

  const signIn = async (id: string, earned: EarnedMedal[] = [], stillLocked: LockedMedal[] = []) => {
    vi.mocked(getMyAchievements).mockResolvedValue({ earned, locked: stillLocked, hidden: 0 })
    useAuthStore().user = person(id)
    stop = startAchievementSync()
    await settle()
  }

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('skips a use without a book once every medal of its achievement is earned', async () => {
    await signIn('ana', [medal('lost_page_copper')])

    await unlockScreenAchievement('lost_page')

    expect(unlockAchievement).not.toHaveBeenCalled()
  })

  it('still sends a use without a book while a medal of it is locked', async () => {
    await signIn('ana', [medal('patience_copper')], [locked('patience_silver')])

    await unlockScreenAchievement('patience')

    expect(unlockAchievement).toHaveBeenCalledWith('patience', undefined)
  })

  it('sends a use with a book even when the achievement is earned, since it may repeat', async () => {
    await signIn('ana', [medal('your_echo_copper')])

    await unlockScreenAchievement('your_echo', 'book-9')

    expect(unlockAchievement).toHaveBeenCalledWith('your_echo', 'book-9')
  })

  it('sends each book once in the session', async () => {
    await signIn('ana')

    await unlockScreenAchievement('where_to_find', 'book-1')
    await unlockScreenAchievement('where_to_find', 'book-1')
    await unlockScreenAchievement('where_to_find', 'book-2')

    expect(vi.mocked(unlockAchievement).mock.calls).toEqual([
      ['where_to_find', 'book-1'],
      ['where_to_find', 'book-2'],
    ])
  })

  it('sends a use without a book once a day', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 7, 10))
    await signIn('ana')

    await unlockScreenAchievement('digger')
    await unlockScreenAchievement('digger')
    vi.setSystemTime(new Date(2026, 11, 8, 10))
    await unlockScreenAchievement('digger')

    expect(unlockAchievement).toHaveBeenCalledTimes(2)
  })

  it('tries again on a later use when the call failed', async () => {
    await signIn('ana')
    vi.mocked(unlockAchievement).mockRejectedValueOnce(new Error('down'))

    await unlockScreenAchievement('lost_page')
    await unlockScreenAchievement('lost_page')

    expect(unlockAchievement).toHaveBeenCalledTimes(2)
  })

  it('holds a use made offline and sends it once the internet is back', async () => {
    await signIn('ana')
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)

    await unlockScreenAchievement('offline')
    await unlockScreenAchievement('offline')
    expect(unlockAchievement).not.toHaveBeenCalled()

    online.mockReturnValue(true)
    window.dispatchEvent(new Event('online'))
    await settle()

    expect(vi.mocked(unlockAchievement).mock.calls).toEqual([['offline', undefined]])
  })

  it('forgets what was sent and held when the person changes', async () => {
    await signIn('ana')
    await unlockScreenAchievement('lost_page')
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await unlockScreenAchievement('offline')

    useAuthStore().user = person('bia')
    await settle()
    online.mockReturnValue(true)
    window.dispatchEvent(new Event('online'))
    await unlockScreenAchievement('lost_page')
    await settle()

    expect(vi.mocked(unlockAchievement).mock.calls).toEqual([
      ['lost_page', undefined],
      ['lost_page', undefined],
    ])
  })
})

describe('seeAchievements', () => {
  it('marks as seen the keys shown, on the server and here', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    vi.mocked(getMyAchievements).mockResolvedValueOnce(view([medal('regular_copper'), medal('night_owl_copper')]))
    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()

    await seeAchievements(['regular_copper'])

    expect(markAchievementsSeen).toHaveBeenCalledWith(['regular_copper'])
    expect(store.earned.map(({ key, seen }) => [key, seen])).toEqual([
      ['regular_copper', true],
      ['night_owl_copper', false],
    ])
  })

  it('skips the call with nothing to mark and keeps them unseen when it fails', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    vi.mocked(getMyAchievements).mockResolvedValueOnce(view([medal('regular_copper')]))
    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()

    await seeAchievements([])
    expect(markAchievementsSeen).not.toHaveBeenCalled()

    vi.mocked(markAchievementsSeen).mockRejectedValueOnce(new Error('down'))
    await expect(seeAchievements(['regular_copper'])).resolves.toBeUndefined()
    expect(store.earned[0]?.seen).toBe(false)
    expect(useErrorReporter().captureException).toHaveBeenCalledWith(expect.any(Error), {
      context: 'achievementSync.seen',
    })
  })
})

describe('announcing new medals', () => {
  const queued = () => useAchievementNotices().notices.value.map(({ content }) => content.keys)

  it('queues one notice with the medals not seen nor announced and tells the server', async () => {
    const auth = useAuthStore()
    const store = useAchievementsStore()
    vi.mocked(getMyAchievements).mockResolvedValueOnce(
      view([
        medal('first_visit_copper', false, false),
        medal('regular_copper', false, true),
        medal('claim_copper', true, false),
      ]),
    )

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()

    expect(queued()).toEqual([['first_visit_copper']])
    expect(markAchievementsAnnounced).toHaveBeenCalledWith(['first_visit_copper'])
    expect(store.earned.find(({ key }) => key === 'first_visit_copper')?.announced).toBe(true)
  })

  it('queues one notice for each achievement below three', async () => {
    const auth = useAuthStore()
    vi.mocked(getMyAchievements).mockResolvedValueOnce(
      view([medal('first_visit_copper', false, false), medal('regular_copper', false, false)]),
    )

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()

    expect(queued()).toEqual([['first_visit_copper'], ['regular_copper']])
  })

  it('does not queue them again when a new read comes before the server answers', async () => {
    const auth = useAuthStore()
    vi.mocked(markAchievementsAnnounced).mockReturnValue(new Promise(() => undefined))
    vi.mocked(getMyAchievements).mockResolvedValue(view([medal('first_visit_copper', false, false)]))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    await reloadAchievements()
    await settle()

    expect(queued()).toEqual([['first_visit_copper']])
    expect(markAchievementsAnnounced).toHaveBeenCalledTimes(1)
  })

  it('queues a repeatable again when its count grew', async () => {
    const auth = useAuthStore()
    vi.mocked(getMyAchievements)
      .mockResolvedValueOnce(view([medal('welcome_back_silver', false, false, 1)]))
      .mockResolvedValueOnce(view([medal('welcome_back_silver', false, false, 2)]))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    await reloadAchievements()
    await settle()

    expect(queued()).toEqual([['welcome_back_silver'], ['welcome_back_silver']])
  })

  it('forgets what was announced and the queued notices when the person changes', async () => {
    const auth = useAuthStore()
    vi.mocked(markAchievementsAnnounced).mockReturnValue(new Promise(() => undefined))
    vi.mocked(getMyAchievements).mockResolvedValue(view([medal('first_visit_copper', false, false)]))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    auth.user = person('bia')
    await settle()

    expect(queued()).toEqual([['first_visit_copper']])
    expect(markAchievementsAnnounced).toHaveBeenCalledTimes(2)
  })

  it('shows the notice once even when the server refuses, and reports it', async () => {
    const auth = useAuthStore()
    vi.mocked(markAchievementsAnnounced).mockRejectedValue(new Error('down'))
    vi.mocked(getMyAchievements).mockResolvedValue(view([medal('first_visit_copper', false, false)]))

    auth.user = person('ana')
    stop = startAchievementSync()
    await settle()
    await reloadAchievements()
    await settle()

    expect(queued()).toEqual([['first_visit_copper']])
    expect(captureException).toHaveBeenCalledWith(expect.any(Error), { context: 'achievementSync.announced' })
  })
})
