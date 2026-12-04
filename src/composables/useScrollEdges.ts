import { useEventListener, useResizeObserver } from '@vueuse/core'
import { ref, type Ref } from 'vue'

export function useScrollEdges(bar: Ref<HTMLElement | null>, items: () => HTMLElement[]) {
  const edges = ref({ start: false, end: false })

  const measure = () => {
    const el = bar.value
    if (!el) return
    edges.value = {
      start: el.scrollLeft > 1,
      end: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    }
  }

  const reveal = (target: Element | null | undefined) => {
    const el = bar.value
    if (!el || !target) return
    const inset = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0
    const edge = el.getBoundingClientRect()
    const box = target.getBoundingClientRect()
    if (box.left < edge.left + inset) el.scrollLeft -= edge.left + inset - box.left
    else if (box.right > edge.right - inset) el.scrollLeft += box.right - (edge.right - inset)
    measure()
  }

  useEventListener(bar, 'scroll', measure, { passive: true })
  useResizeObserver(() => [bar.value, ...items()], measure)

  return { edges, measure, reveal }
}
