<template>
  <img
    v-if="earned"
    class="medal"
    :class="`medal--${size}`"
    :src="ART[difficulty]"
    :alt="label ?? ''"
    :aria-hidden="label ? undefined : 'true'"
    width="192"
    height="192"
    decoding="async"
  />
  <span
    v-else
    class="medal medal--empty"
    :class="`medal--${size}`"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  />
</template>

<script lang="ts" setup>
import type { MedalDifficulty } from '@/types'

import copper from '@/assets/achievements/medal-copper.webp'
import gold from '@/assets/achievements/medal-gold.webp'
import silver from '@/assets/achievements/medal-silver.webp'

const ART: Record<MedalDifficulty, string> = { copper, silver, gold }

withDefaults(
  defineProps<{
    difficulty: MedalDifficulty
    earned: boolean
    size?: 'sm' | 'md' | 'lg'
    label?: string
  }>(),
  { size: 'md', label: undefined },
)
</script>

<style lang="scss" scoped>
.medal {
  --size: var(--medal-md);

  display: inline-block;
  flex-shrink: 0;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;

  &--sm {
    --size: var(--medal-sm);
  }

  &--lg {
    --size: var(--medal-lg);
  }

  &--empty {
    position: relative;
    background: var(--medal-empty);
    outline: var(--medal-empty-ring) dashed var(--color-text-subtle);
    outline-offset: calc(-1 * var(--medal-empty-ring));

    &::after {
      position: absolute;
      inset: 19%;
      content: '';
      background: var(--medal-empty-line);
      mask: url('@/assets/achievements/logo-mask.png') center / contain no-repeat;
    }
  }
}
</style>
