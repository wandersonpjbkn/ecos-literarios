import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

import type { AuthUser, Book } from '@/types'

import { useAuthStore, useBooksStore } from '@/stores'

import { unlockScreenAchievement } from '@/composables/achievementSync'
import {
  isFoundingDate,
  openEco,
  openFromSearch,
  startFrameAchievements,
  streak,
  tapLogo,
  watchCatalogFilters,
  watchCatalogOrder,
  watchCatalogSearch,
  watchEcoOfTheWeek,
  watchMissingBook,
} from '@/composables/screenAchievements'

vi.mock('@/composables/achievementSync', () => ({ unlockScreenAchievement: vi.fn(() => Promise.resolve()) }))

const person = (id: string): AuthUser => ({ _id: id, email: `${id}@ecos.test`, name: id, role: 'viewer' })

const setOnline = (online: boolean) => {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online })
  window.dispatchEvent(new Event(online ? 'online' : 'offline'))
}

const installed = (standalone: boolean) =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation(
      (query: string) => ({ matches: standalone && query === '(display-mode: standalone)' }) as MediaQueryList,
    )

let stop: () => void = () => undefined

beforeEach(() => {
  setActivePinia(createPinia())
  vi.mocked(unlockScreenAchievement).mockClear()
  setOnline(true)
})

afterEach(() => {
  stop()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('streak', () => {
  it('reaches after the given hits in a row, once, and starts over', () => {
    vi.useFakeTimers()
    const reach = vi.fn()
    const taps = streak(3, 1500, reach)

    taps.hit()
    taps.hit()
    expect(reach).not.toHaveBeenCalled()
    taps.hit()
    expect(reach).toHaveBeenCalledTimes(1)
    taps.hit()
    taps.hit()
    expect(reach).toHaveBeenCalledTimes(1)
  })

  it('starts over after a pause longer than the limit', () => {
    vi.useFakeTimers()
    const reach = vi.fn()
    const taps = streak(3, 1500, reach)

    taps.hit()
    taps.hit()
    vi.advanceTimersByTime(1501)
    taps.hit()
    taps.hit()
    expect(reach).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1500)
    taps.hit()
    expect(reach).toHaveBeenCalledTimes(1)
  })

  it('starts over when asked', () => {
    const reach = vi.fn()
    const taps = streak(2, 1500, reach)

    taps.hit()
    taps.reset()
    taps.hit()
    expect(reach).not.toHaveBeenCalled()
  })
})

describe('tapLogo', () => {
  it('unlocks Toque no logo at the seventh tap in a row', () => {
    vi.useFakeTimers()
    for (let tap = 0; tap < 6; tap++) tapLogo()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    tapLogo()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('logo_taps')
  })
})

describe('startFrameAchievements', () => {
  it('unlocks Na tela inicial for someone in the installed app, also when signing in later', async () => {
    installed(true)
    stop = startFrameAchievements()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    useAuthStore().user = person('ana')
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('home_screen')
  })

  it('does not unlock Na tela inicial in the browser tab', async () => {
    installed(false)
    useAuthStore().user = person('ana')
    stop = startFrameAchievements()
    await nextTick()

    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('home_screen')
  })

  it('unlocks Sem sinal when the internet drops, and when someone signs in without it', async () => {
    installed(false)
    useAuthStore().user = person('ana')
    stop = startFrameAchievements()

    setOnline(false)
    expect(unlockScreenAchievement).toHaveBeenCalledWith('offline')

    vi.mocked(unlockScreenAchievement).mockClear()
    useAuthStore().user = person('bia')
    await nextTick()
    expect(unlockScreenAchievement).toHaveBeenCalledWith('offline')
  })

  it('stops listening when stopped', () => {
    installed(false)
    useAuthStore().user = person('ana')
    stop = startFrameAchievements()
    stop()

    setOnline(false)

    expect(unlockScreenAchievement).not.toHaveBeenCalled()
  })
})

describe('isFoundingDate', () => {
  it('knows the club birthday written as 15/05 or 15 de maio', () => {
    expect(['15/05', ' 15/05 ', '15 de maio', '15 De  Maio'].map(isFoundingDate)).toEqual([true, true, true, true])
  })

  it('does not take other dates nor a longer search', () => {
    expect(['15/06', '5/05', '15/05/2020', 'livro de 15 de maio', '15 maio'].map(isFoundingDate)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ])
  })
})

describe('watchCatalogSearch', () => {
  const mountSearch = (ready = true) => {
    const term = ref('')
    const results = ref(3)
    const loaded = ref(ready)
    stop = watchCatalogSearch({ term, results, ready: loaded })
    return { term, results, loaded }
  }

  it('unlocks Busca no vazio when a search finds nothing', async () => {
    const { term, results } = mountSearch()

    term.value = 'zzz'
    results.value = 0
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('empty_search')
  })

  it('does not take an empty catalog or a page without a search as an empty search', async () => {
    const { term, results, loaded } = mountSearch(false)
    term.value = 'zzz'
    results.value = 0
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    loaded.value = true
    term.value = ''
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()
  })

  it('unlocks Data de fundação for the club birthday, with or without results', async () => {
    const { term } = mountSearch()

    term.value = '15 de maio'
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('founding_date')
    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('empty_search')
  })
})

describe('openFromSearch', () => {
  it('unlocks Achado when a book opens from a search, and not without one', () => {
    openFromSearch('')
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    openFromSearch('circe')

    expect(unlockScreenAchievement).toHaveBeenCalledWith('found')
  })
})

describe('watchCatalogOrder', () => {
  const changeTo = async (order: { value: string }, value: string) => {
    order.value = value
    await nextTick()
  }

  it('unlocks Outra ordem when the order changes, and not when the catalog opens', async () => {
    const order = ref('titulo')
    stop = watchCatalogOrder(order)
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    await changeTo(order, 'recentes')

    expect(unlockScreenAchievement).toHaveBeenCalledWith('other_order')
  })

  it('unlocks Indeciso at the fifth change in a row', async () => {
    vi.useFakeTimers()
    const order = ref('recentes')
    stop = watchCatalogOrder(order)
    for (const value of ['titulo', 'autor', 'recentes', 'titulo']) await changeTo(order, value)
    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('indecisive')

    await changeTo(order, 'autor')

    expect(unlockScreenAchievement).toHaveBeenCalledWith('indecisive')
  })

  it('starts Indeciso over after 10 s without a change, and on a new visit to the catalog', async () => {
    vi.useFakeTimers()
    const order = ref('recentes')
    stop = watchCatalogOrder(order)
    for (const value of ['titulo', 'autor', 'recentes']) await changeTo(order, value)
    vi.advanceTimersByTime(10_001)
    for (const value of ['titulo', 'autor', 'recentes']) await changeTo(order, value)
    stop()
    stop = watchCatalogOrder(order)
    for (const value of ['titulo', 'autor']) await changeTo(order, value)

    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('indecisive')
  })
})

describe('watchCatalogFilters', () => {
  it('unlocks Garimpo when a filter is on, also when the catalog opens with one', async () => {
    const filtering = ref(true)
    stop = watchCatalogFilters(filtering)
    expect(unlockScreenAchievement).toHaveBeenCalledWith('digger')
  })

  it('waits for a filter to be on', async () => {
    const filtering = ref(false)
    stop = watchCatalogFilters(filtering)
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    filtering.value = true
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('digger')
  })
})

describe('openEco', () => {
  it('unlocks Ouvido atento when the eco of the week opens', () => {
    openEco(new Date(2026, 11, 8))

    expect(unlockScreenAchievement).toHaveBeenCalledWith('echo_ear')
    expect(unlockScreenAchievement).not.toHaveBeenCalledWith('monday_echo')
  })

  it('unlocks Eco de segunda when it opens on Monday, the first day of the eco week', () => {
    openEco(new Date(2026, 11, 7, 0, 5))

    expect(unlockScreenAchievement).toHaveBeenCalledWith('echo_ear')
    expect(unlockScreenAchievement).toHaveBeenCalledWith('monday_echo')
  })
})

describe('watchEcoOfTheWeek', () => {
  const book = (id: string, owner?: string) => ({ id, quem_user_id: owner }) as Book

  it('unlocks Sua vez de ecoar with the book when the eco is a book the person mentioned', async () => {
    useAuthStore().user = person('ana')
    const eco = ref<Book | null>(book('b1', 'bia'))
    stop = watchEcoOfTheWeek(eco)
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    eco.value = book('b2', 'ana')
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('your_echo', 'b2')
  })

  it('checks right away, when the catalog opens with the eco', () => {
    useAuthStore().user = person('ana')
    stop = watchEcoOfTheWeek(ref<Book | null>(book('b3', 'ana')))

    expect(unlockScreenAchievement).toHaveBeenCalledWith('your_echo', 'b3')
  })

  it('does not unlock without a person or a mention, and checks again when the person changes', async () => {
    const eco = ref<Book | null>(book('b4'))
    stop = watchEcoOfTheWeek(eco)
    useAuthStore().user = person('ana')
    await nextTick()
    eco.value = book('b5', 'bia')
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    useAuthStore().user = person('bia')
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('your_echo', 'b5')
  })
})

describe('watchMissingBook', () => {
  const GONE = 'f'.repeat(24)
  const loadedNow = () => {
    const store = useBooksStore()
    store.loading = false
    store.error = null
    store.savedAt = Date.now() + 1
    return store
  }

  it('unlocks Fantasma when a book id is not in the catalog loaded in this session', () => {
    loadedNow()
    stop = watchMissingBook(ref(GONE), ref(false))

    expect(unlockScreenAchievement).toHaveBeenCalledWith('ghost')
  })

  it('waits for the catalog to load from the API', async () => {
    const store = useBooksStore()
    store.savedAt = 1
    store.loading = true
    stop = watchMissingBook(ref(GONE), ref(false))
    store.loading = false
    await nextTick()
    expect(unlockScreenAchievement).not.toHaveBeenCalled()

    store.savedAt = Date.now() + 1
    await nextTick()

    expect(unlockScreenAchievement).toHaveBeenCalledWith('ghost')
  })

  it('does not take a malformed id, a found book, a new load or a load error as a ghost', async () => {
    const store = loadedNow()
    store.loading = true
    stop = watchMissingBook(ref(GONE), ref(false))
    stop()
    store.loading = false
    stop = watchMissingBook(ref('nada-aqui'), ref(false))
    stop()
    stop = watchMissingBook(ref(GONE), ref(true))
    stop()
    store.error = 'HTTP 503'
    stop = watchMissingBook(ref(GONE), ref(false))
    await nextTick()

    expect(unlockScreenAchievement).not.toHaveBeenCalled()
  })
})
