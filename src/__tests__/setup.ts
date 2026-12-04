import { afterEach, beforeEach, expect, vi } from 'vitest'

const unresolved: string[] = []

beforeEach(() => {
  const warn = console.warn.bind(console)
  vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
    const text = args.map(String).join(' ')
    if (text.includes('Failed to resolve component')) unresolved.push(text)
    warn(...args)
  })
})

afterEach(() => {
  expect(unresolved.splice(0)).toEqual([])
})
