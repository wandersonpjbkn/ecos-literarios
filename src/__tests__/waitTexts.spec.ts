import { describe, expect, it } from 'vitest'

const sources = import.meta.glob(['/src/**/*.{vue,ts}', '!/src/**/__tests__/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const offending = (pattern: RegExp) =>
  Object.entries(sources).flatMap(([file, text]) =>
    text.split('\n').flatMap((line, index) => (pattern.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : [])),
  )

describe('wait texts', () => {
  it('name what is loading with its article', () => {
    expect(offending(/Carregando (?!(o|a|os|as|seu|sua|seus|suas)\b)[\p{L}{]/u)).toEqual([])
  })

  it('never use an ellipsis as the wait sign', () => {
    expect(offending(/\b\p{L}+ndo(…|\.\.\.)/u)).toEqual([])
  })
})
