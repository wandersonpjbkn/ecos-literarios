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

const justSelected = (record: MutationRecord) =>
  record.type === 'attributes' &&
  record.target instanceof HTMLElement &&
  record.target.classList.contains('is-selected') &&
  !(record.oldValue ?? '').split(/\s+/).includes('is-selected')

useMutationObserver(
  strip,
  (records) => {
    measure()
    const chip = records.find(justSelected)?.target
    if (chip instanceof HTMLElement) reveal(chip)
  },
  { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true },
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
