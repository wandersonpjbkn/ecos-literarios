<template>
  <div class="star-rating">
    <span class="star-rating__stars" role="img" :aria-label="spoken">
      <span v-for="star in RATING_MAX" :key="star" class="star-rating__star">
        <BaseIcon name="star-outline" class="star-rating__icon star-rating__icon--empty" aria-hidden="true" />
        <BaseIcon
          v-if="starClip(value, star)"
          name="star"
          class="star-rating__icon star-rating__icon--fill"
          :style="{ clipPath: starClip(value, star) }"
          aria-hidden="true"
        />
      </span>
    </span>
    <span v-if="value" class="star-rating__value" aria-hidden="true">{{ ratingWritten(value) }}</span>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

import { RATING_MAX, ratingNumber, ratingWord, ratingWritten, starClip } from '@/data/rating'

import BaseIcon from '@/components/ui/BaseIcon.vue'

const props = defineProps<{
  value: number | null
  label: string
}>()

const spoken = computed(() =>
  props.value
    ? `${props.label}: ${ratingNumber(props.value)} de ${RATING_MAX}, ${ratingWord(props.value)}`
    : `Sem ${props.label.toLowerCase()}`,
)
</script>

<style lang="scss" scoped>
.star-rating {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);

  &__stars {
    display: inline-flex;
    gap: var(--space-1);
  }

  &__star {
    position: relative;
    display: inline-flex;
  }

  &__icon {
    width: var(--icon-lg);
    height: var(--icon-lg);
    flex-shrink: 0;
    color: var(--color-text-secondary);

    &--empty {
      color: var(--color-text-subtle);
    }

    &--fill {
      position: absolute;
      inset: 0;
    }
  }

  &__value {
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);
  }
}
</style>
