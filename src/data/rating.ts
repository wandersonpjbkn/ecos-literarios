const SCALE = ['Ruim', 'Regular', 'Bom', 'Muito bom', 'Perfeito'] as const

export const RATING_MAX = SCALE.length

export const ratingWord = (value: number): string => SCALE[Math.max(1, Math.floor(value)) - 1] ?? ''

export const ratingNumber = (value: number): string => String(value).replace('.', ',')

export const ratingWritten = (value: number): string => `${ratingNumber(value)} (${ratingWord(value)})`

export const starClip = (value: number | null, star: number): string => {
  const share = Math.max(0, Math.min(1, (value ?? 0) - (star - 1)))
  return share ? `inset(0 ${(1 - share) * 100}% 0 0)` : ''
}
