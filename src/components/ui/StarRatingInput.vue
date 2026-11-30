<template>
  <fieldset class="star-input" :disabled="disabled">
    <legend class="star-input__legend">{{ label }}</legend>

    <div ref="stars" class="star-input__stars" @mouseleave="hovered = null">
      <span v-for="star in RATING_MAX" :key="star" class="star-input__star">
        <BaseIcon name="star-outline" class="star-input__icon star-input__icon--empty" aria-hidden="true" />
        <BaseIcon
          v-if="starClip(shown, star)"
          name="star"
          class="star-input__icon star-input__icon--fill"
          :style="{ clipPath: starClip(shown, star) }"
          aria-hidden="true"
        />
        <label
          v-for="step in [star - 0.5, star]"
          :key="step"
          class="star-input__half"
          :class="{ 'star-input__half--right': step === star }"
          @pointerenter="preview($event, step)"
        >
          <input
            type="radio"
            class="star-input__radio"
            :name="groupName"
            :value="step"
            :checked="modelValue === step"
            @change="emit('update:modelValue', step)"
          />
          <span class="star-input__spoken">{{ ratingWritten(step) }}</span>
        </label>
      </span>
    </div>

    <div class="star-input__foot">
      <span class="star-input__value" aria-hidden="true">{{ shown ? ratingWritten(shown) : 'Sem nota' }}</span>
      <AppButton v-if="modelValue" variant="ghost" size="md" @click="clear">Tirar a nota</AppButton>
    </div>
  </fieldset>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, useId } from 'vue'

import { RATING_MAX, ratingWritten, starClip } from '@/data/rating'

import AppButton from '@/components/ui/AppButton.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

const props = defineProps<{
  modelValue: number | null
  label: string
  disabled?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()

const groupName = useId()
const hovered = ref<number | null>(null)
const shown = computed(() => hovered.value ?? props.modelValue)

const stars = ref<HTMLElement | null>(null)

const preview = (event: PointerEvent, step: number) => {
  if (event.pointerType === 'mouse' && !props.disabled) hovered.value = step
}

const clear = async () => {
  emit('update:modelValue', null)
  await nextTick()
  stars.value?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus()
}
</script>

<style lang="scss" scoped>
.star-input {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;

  &__legend {
    margin-bottom: var(--space-2);
    padding: 0;
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);
  }

  &__stars {
    display: flex;
    flex-wrap: wrap;
  }

  &__star {
    position: relative;
    display: inline-flex;
    width: var(--touch-cta);
    height: var(--touch-cta);
    align-items: center;
    justify-content: center;
  }

  &__icon {
    position: absolute;
    inset: var(--space-2);
    width: calc(var(--touch-cta) - var(--space-4));
    height: calc(var(--touch-cta) - var(--space-4));
    color: var(--color-text-secondary);
    pointer-events: none;

    &--empty {
      color: var(--color-text-subtle);
    }
  }

  &__half {
    position: absolute;
    inset: 0 50% 0 0;
    cursor: pointer;
    border-radius: var(--radius-sm);

    &--right {
      inset: 0 0 0 50%;
    }

    &:has(:focus-visible) {
      outline: 2px solid var(--color-border-focus);
      outline-offset: calc(var(--space-1) * -1);
    }
  }

  &__radio,
  &__spoken {
    @include visually-hidden;
  }

  &__foot {
    display: flex;
    min-height: var(--touch-min);
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__value {
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);
  }

  &:disabled &__half {
    cursor: default;
  }
}
</style>
