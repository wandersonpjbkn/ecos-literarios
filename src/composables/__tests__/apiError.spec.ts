import { describe, expect, it } from 'vitest'

import { ApiError, ApiTimeoutError, DuplicateBookError, errorText, toApiError } from '@/composables/apiError'

const FALLBACK = 'Não foi possível salvar o nome. Tente de novo.'

describe('errorText', () => {
  it('shows the screen text when the call ran out of time', () => {
    expect(errorText(new ApiTimeoutError('https://api.test/users/me', 'PATCH'), FALLBACK)).toBe(FALLBACK)
  })

  it('keeps the message the server sent', () => {
    expect(errorText(new ApiError('Esse nome já está em uso.', 409, 'PATCH /users/me'), FALLBACK)).toBe(
      'Esse nome já está em uso.',
    )
  })

  it('falls back for anything that is not an API error', () => {
    expect(errorText(new TypeError('Failed to fetch'), FALLBACK)).toBe(FALLBACK)
  })
})

describe('toApiError', () => {
  const answer = (status: number, body: unknown) =>
    Object.assign(new Response(JSON.stringify(body), { status }), { url: 'https://api.test/books' })

  it('keeps the book that already exists when the API refuses a duplicate', async () => {
    const err = await toApiError(
      answer(409, {
        error: 'O livro "Dom Casmurro" já está no catálogo.',
        book: { _id: 'b1', titulo: 'Dom Casmurro' },
      }),
      'Não foi possível salvar. Tente de novo.',
      'POST',
    )
    expect(err).toBeInstanceOf(DuplicateBookError)
    expect((err as DuplicateBookError).book).toEqual({ _id: 'b1', titulo: 'Dom Casmurro' })
    expect(err.message).toBe('O livro "Dom Casmurro" já está no catálogo.')
  })

  it('stays a plain API error for a conflict without a book', async () => {
    const err = await toApiError(answer(409, { error: 'O subgênero "Terror" já existe.' }), 'x', 'POST')
    expect(err).not.toBeInstanceOf(DuplicateBookError)
  })
})
