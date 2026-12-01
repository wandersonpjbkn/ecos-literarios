import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import { useBookAction } from '@/composables/useBookAction'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn(), currentRoute: ref({ fullPath: '/' }) }) }))
vi.mock('@/stores', () => ({ useAuthStore: () => ({ isLoggedIn: true }) }))
vi.mock('@/composables/useCanWrite', () => ({ useCanWrite: () => ref(true) }))

describe('useBookAction', () => {
  it('retries the last action that failed', async () => {
    const { error, retry, run } = useBookAction(ref('book-1'))
    const action = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(undefined)

    await run(action, 'Não foi possível salvar. Tente de novo.')
    expect(error.value).not.toBe('')

    await retry()
    expect(action).toHaveBeenCalledTimes(2)
    expect(action).toHaveBeenLastCalledWith('book-1')
    expect(error.value).toBe('')
  })
})
