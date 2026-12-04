<template>
  <div ref="strip" class="chip-strip edge-fade" :class="{ 'has-more-start': edges.start, 'has-more-end': edges.end }">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import { useMutationObserver } from '@vueuse/core'
import { onMounted, ref } from 'vue'

import { useScrollEdges } from '@/composables/useScrollEdges'

const strip = ref<HTMLElement | null>(null)

const chips = () => (strip.value ? ([...strip.value.children] as HTMLElement[]) : [])

const { edges, measure, reveal } = useScrollEdges(strip, chips)

const revealSelected = () => {
  measure()
  reveal(strip.value?.querySelector('.is-selected'))
}

onMounted(revealSelected)

useMutationObserver(
  strip,
  (records) => {
    if (records.some((record) => record.target !== strip.value)) revealSelected()
  },
  { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] },
)
</script>

<style lang="scss" scoped>
.chip-strip {
  display: flex;
  scroll-padding-inline: var(--fade);
  min-width: 0;
  align-items: center;
  gap: var(--space-2);
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  > :deep(*) {
    flex-shrink: 0;
  }

  @media (min-width: $bp-tablet-min) {
    flex-wrap: wrap;
    overflow: visible;
  }
}
</style>
