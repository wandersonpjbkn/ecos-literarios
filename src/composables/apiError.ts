export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly endpoint: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const endpointOf = (url: string, method: string) => {
  let path = url
  try {
    path = new URL(url).pathname
  } catch {}
  return `${method} ${path.replace(/[a-f\d]{24}/gi, ':id')}`
}

export class ApiTimeoutError extends ApiError {
  constructor(url: string, method = 'GET') {
    super('A plataforma demorou para responder. Tente de novo.', 0, endpointOf(url, method))
    this.name = 'ApiTimeoutError'
  }
}

export type ExistingBook = { _id: string; titulo: string }

export class DuplicateBookError extends ApiError {
  constructor(
    message: string,
    endpoint: string,
    readonly book: ExistingBook,
  ) {
    super(message, 409, endpoint)
    this.name = 'DuplicateBookError'
  }
}

const isExistingBook = (value: unknown): value is ExistingBook =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ExistingBook)._id === 'string' &&
  typeof (value as ExistingBook).titulo === 'string'

export const toApiError = async (res: Response, fallback: string, method = 'GET'): Promise<ApiError> => {
  const body = (await res.json().catch(() => ({}))) as { error?: string; book?: unknown }
  const endpoint = endpointOf(res.url, method)
  if (res.status === 409 && isExistingBook(body.book)) {
    const { _id, titulo } = body.book
    return new DuplicateBookError(body.error ?? fallback, endpoint, { _id, titulo })
  }
  return new ApiError(body.error ?? fallback, res.status, endpoint)
}

export const errorText = (e: unknown, fallback: string): string =>
  e instanceof ApiError && !(e instanceof ApiTimeoutError) ? e.message : fallback
