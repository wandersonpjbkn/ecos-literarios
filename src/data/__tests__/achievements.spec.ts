import { describe, expect, it } from 'vitest'

import {
  achievementFamilies,
  medalsByDifficulty,
  newAchievements,
  noticeGroups,
  unseenAchievements,
} from '@/data/achievements'
import type { AchievementsView, EarnedMedal, LockedMedal, MedalDifficulty } from '@/types'

const describeMedal = (achievement: string, difficulty: MedalDifficulty, family: string) => ({
  key: `${achievement}_${difficulty}`,
  achievement,
  name: achievement,
  family,
  difficulty,
  description: `${achievement} ${difficulty}`,
})

const earned = (
  achievement: string,
  difficulty: MedalDifficulty,
  family: string,
  extra: Partial<EarnedMedal> = {},
) => ({
  ...describeMedal(achievement, difficulty, family),
  unlocked_at: '2026-12-05T12:00:00.000Z',
  count: 1,
  seen: true,
  announced: true,
  ...extra,
})

const locked = (
  achievement: string,
  difficulty: MedalDifficulty,
  family: string,
  extra: Partial<LockedMedal> = {},
) => ({
  ...describeMedal(achievement, difficulty, family),
  ...extra,
})

const view: AchievementsView = {
  earned: [
    earned('first_visit', 'copper', 'Chegada e volta'),
    earned('regular', 'copper', 'Chegada e volta', { seen: false }),
    earned('welcome_back', 'silver', 'Chegada e volta', { count: 2 }),
    earned('claim', 'copper', 'Identidade'),
    earned('jurassic', 'gold', 'Legado'),
  ],
  locked: [
    locked('regular', 'silver', 'Chegada e volta', { value: 12, threshold: 30 }),
    locked('regular', 'gold', 'Chegada e volta', { value: 12, threshold: 100 }),
    locked('first_echo', 'copper', 'Menções', { value: 0, threshold: 1 }),
    locked('collector', 'silver', 'Meta'),
  ],
  hidden: 10,
}

describe('achievementFamilies', () => {
  it('groups the medals by family and achievement, keeping Legacy last', () => {
    const families = achievementFamilies(view)

    expect(families.map(({ name }) => name)).toEqual(['Chegada e volta', 'Menções', 'Meta', 'Identidade', 'Legado'])
    expect(families[0]?.rows.map(({ achievement }) => achievement)).toEqual(['regular', 'first_visit', 'welcome_back'])
  })

  it('orders the medals of a row by color and points at the next one to win', () => {
    const regular = achievementFamilies(view)[0]?.rows[0]

    expect(regular?.medals.map(({ difficulty, earned }) => [difficulty, earned])).toEqual([
      ['copper', true],
      ['silver', false],
      ['gold', false],
    ])
    expect(regular?.description).toBe('regular silver')
    expect(regular?.progress).toEqual({ value: 12, threshold: 30 })
  })

  it('shows no bar where the API sends no progress or the goal is a single step', () => {
    const rows = achievementFamilies(view).flatMap((family) => family.rows)
    const progressOf = (key: string) => rows.find(({ achievement }) => achievement === key)?.progress

    expect(progressOf('collector')).toBeUndefined()
    expect(progressOf('first_echo')).toBeUndefined()
  })

  it('describes a finished row by its last medal and tells repeats and unseen ones', () => {
    const rows = achievementFamilies(view).flatMap((family) => family.rows)
    const row = (key: string) => rows.find(({ achievement }) => achievement === key)

    expect(row('welcome_back')?.description).toBe('welcome_back silver')
    expect(row('welcome_back')?.times).toBe(2)
    expect(row('first_visit')?.times).toBeUndefined()
    expect(row('regular')?.unseenKeys).toEqual(['regular_copper'])
    expect(row('first_visit')?.unseenKeys).toEqual([])
  })
})

describe('medalsByDifficulty', () => {
  it('counts the medals won of each color', () => {
    expect(medalsByDifficulty(view.earned)).toEqual({ copper: 3, silver: 1, gold: 1 })
  })
})

describe('newAchievements', () => {
  it('lists each achievement with a new medal once, by its best new color, in the order they arrived', () => {
    const earnedNow = [
      earned('regular', 'copper', 'Chegada e volta'),
      earned('regular', 'silver', 'Chegada e volta'),
      earned('claim', 'copper', 'Identidade'),
      earned('first_visit', 'copper', 'Chegada e volta'),
    ]

    expect(newAchievements(earnedNow, ['claim_copper', 'regular_copper', 'regular_silver'])).toEqual([
      { achievement: 'claim', name: 'claim', difficulty: 'copper' },
      { achievement: 'regular', name: 'regular', difficulty: 'silver' },
    ])
    expect(newAchievements(earnedNow, [])).toEqual([])
  })
})

describe('unseenAchievements', () => {
  it('counts achievements with a medal not seen yet, once each', () => {
    expect(unseenAchievements(view.earned)).toBe(1)
    expect(
      unseenAchievements([
        earned('regular', 'copper', 'Chegada e volta', { seen: false }),
        earned('regular', 'silver', 'Chegada e volta', { seen: false }),
      ]),
    ).toBe(1)
  })
})

describe('noticeGroups', () => {
  const won = [
    earned('regular', 'copper', 'Chegada e volta'),
    earned('regular', 'silver', 'Chegada e volta'),
    earned('claim', 'copper', 'Identidade'),
    earned('first_visit', 'copper', 'Chegada e volta'),
    earned('night_owl', 'gold', 'Calendário'),
    earned('favorite', 'copper', 'Favoritos'),
  ]

  it('gives one notice per achievement, by its best new color, below three', () => {
    expect(noticeGroups(won, ['regular_copper', 'regular_silver', 'claim_copper'])).toEqual([
      {
        keys: ['regular_copper', 'regular_silver'],
        target: 'regular',
        difficulty: 'silver',
        title: 'Conquista de Prata',
        name: 'regular',
        many: false,
        speech: 'Conquista de Prata: regular.',
      },
      {
        keys: ['claim_copper'],
        target: 'claim',
        difficulty: 'copper',
        title: 'Conquista de Cobre',
        name: 'claim',
        many: false,
        speech: 'Conquista de Cobre: claim.',
      },
    ])
  })

  it('joins three achievements in one notice, with the best color and all names', () => {
    expect(noticeGroups(won, ['claim_copper', 'night_owl_gold', 'first_visit_copper'])).toEqual([
      {
        keys: ['claim_copper', 'night_owl_gold', 'first_visit_copper'],
        target: 'claim',
        difficulty: 'gold',
        title: '3 conquistas novas',
        name: 'claim, night_owl e first_visit',
        many: true,
        speech: '3 conquistas novas: claim, night_owl e first_visit.',
      },
    ])
  })

  it('names two and counts the rest from four on', () => {
    const [notice] = noticeGroups(won, ['claim_copper', 'regular_copper', 'first_visit_copper', 'favorite_copper'])

    expect(notice?.title).toBe('4 conquistas novas')
    expect(notice?.name).toBe('claim, regular e mais 2')
  })

  it('gives nothing for keys it does not know', () => {
    expect(noticeGroups(won, ['nothing_copper'])).toEqual([])
  })
})
