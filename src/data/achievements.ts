import type { AchievementsView, EarnedMedal, MedalDifficulty } from '@/types'

export const DIFFICULTY_ORDER: readonly MedalDifficulty[] = ['copper', 'silver', 'gold']

export const DIFFICULTY_LABEL: Record<MedalDifficulty, string> = { copper: 'Cobre', silver: 'Prata', gold: 'Ouro' }

export interface RowMedal {
  key: string
  difficulty: MedalDifficulty
  earned: boolean
}

export interface AchievementRow {
  achievement: string
  name: string
  description: string
  medals: RowMedal[]
  progress?: { value: number; threshold: number }
  times?: number
  unseenKeys: string[]
}

export interface AchievementFamily {
  name: string
  rows: AchievementRow[]
}

type Medal = (AchievementsView['earned'] | AchievementsView['locked'])[number]

const isEarned = (medal: Medal): medal is EarnedMedal => 'unlocked_at' in medal

const toRow = (medals: Medal[]): AchievementRow => {
  const sorted = [...medals].sort(
    (a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty),
  )
  const next = sorted.find((medal) => !isEarned(medal))
  const shown = next ?? sorted[sorted.length - 1]
  const won = sorted.filter(isEarned)
  const repeats = Math.max(0, ...won.map(({ count }) => count))
  const progress =
    next && !isEarned(next) && next.value !== undefined && next.threshold !== undefined && next.threshold > 1
      ? { value: next.value, threshold: next.threshold }
      : undefined

  return {
    achievement: shown?.achievement ?? '',
    name: shown?.name ?? '',
    description: shown?.description ?? '',
    medals: sorted.map((medal) => ({ key: medal.key, difficulty: medal.difficulty, earned: isEarned(medal) })),
    ...(progress && { progress }),
    ...(repeats > 1 && { times: repeats }),
    unseenKeys: won.filter(({ seen }) => !seen).map(({ key }) => key),
  }
}

export const achievementFamilies = (view: AchievementsView): AchievementFamily[] => {
  const families = new Map<string, Map<string, Medal[]>>()
  for (const medal of [...view.locked, ...view.earned]) {
    const rows = families.get(medal.family) ?? new Map<string, Medal[]>()
    rows.set(medal.achievement, [...(rows.get(medal.achievement) ?? []), medal])
    families.set(medal.family, rows)
  }
  return [...families].map(([name, rows]) => ({ name, rows: [...rows.values()].map(toRow) }))
}

export interface NewAchievement {
  achievement: string
  name: string
  difficulty: MedalDifficulty
}

export const newAchievements = (earned: EarnedMedal[], keys: readonly string[]): NewAchievement[] => {
  const best = new Map<string, NewAchievement>()
  for (const key of keys) {
    const medal = earned.find((candidate) => candidate.key === key)
    if (!medal) continue
    const current = best.get(medal.achievement)
    if (current && DIFFICULTY_ORDER.indexOf(current.difficulty) >= DIFFICULTY_ORDER.indexOf(medal.difficulty)) continue
    best.set(medal.achievement, { achievement: medal.achievement, name: medal.name, difficulty: medal.difficulty })
  }
  return [...best.values()]
}

export const medalsByDifficulty = (earned: EarnedMedal[]): Record<MedalDifficulty, number> => {
  const counts: Record<MedalDifficulty, number> = { copper: 0, silver: 0, gold: 0 }
  for (const { difficulty } of earned) counts[difficulty] += 1
  return counts
}

export const unseenAchievements = (earned: EarnedMedal[]): number =>
  new Set(earned.filter(({ seen }) => !seen).map(({ achievement }) => achievement)).size
