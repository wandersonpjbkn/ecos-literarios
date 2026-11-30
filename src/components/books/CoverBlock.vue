<template>
  <div class="cover-block" :class="{ 'cover-block--page': size === 'page' }" :style="tintVars">
    <span class="cover-block__title">{{ title }}</span>
    <span v-if="!showImage" class="cover-block__missing">sem capa</span>

    <img v-if="showImage" :src="coverUrl" alt="" class="cover-block__img" loading="lazy" @error="imageFailed = true" />

    <span v-if="badge" class="cover-block__badge">{{ badge }}</span>

    <span v-if="featured" class="cover-block__featured" role="img" aria-label="Destaque do clube">
      <BaseIcon name="star" class="cover-block__star" aria-hidden="true" />
    </span>

    <span v-if="clubReading" class="cover-block__reading" role="img" aria-label="Leitura do encontro">
      <BaseIcon name="wings" class="cover-block__wings" aria-hidden="true" />
    </span>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'

import { useCategoryColors } from '@/composables'

import BaseIcon from '@/components/ui/BaseIcon.vue'

const BADGED_FORMATS = ['Mangá', 'HQ']

const props = defineProps<{
  title: string
  genre?: string
  format?: string
  coverUrl?: string
  size?: 'grid' | 'page'
  featured?: boolean
  clubReading?: boolean
}>()

const imageFailed = ref(false)

const tintVars = computed(() => {
  const tint = useCategoryColors().coverTint(props.genre)
  return {
    '--tint-bg': `var(--tint-${tint}-bg)`,
    '--tint-line': `var(--tint-${tint}-line)`,
    '--tint-ink': `var(--tint-${tint}-ink)`,
  }
})
const showImage = computed(() => !!props.coverUrl && !imageFailed.value)
const badge = computed(() => (props.format && BADGED_FORMATS.includes(props.format) ? props.format : null))

watch(
  () => props.coverUrl,
  () => (imageFailed.value = false),
)
</script>

<style lang="scss" scoped>
.cover-block {
  position: relative;

  display: flex;
  height: var(--cover-h);
  padding: var(--space-5) var(--space-3);
  overflow: hidden;

  align-items: center;
  justify-content: center;
  text-align: center;

  background: var(--tint-bg);
  border: 1px solid var(--tint-line);
  border-radius: var(--radius-md);

  @media (min-width: $bp-tablet-min) {
    height: var(--cover-h-lg);
  }

  &__title {
    display: -webkit-box;
    overflow: hidden;

    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-title);
    color: var(--tint-ink);

    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;

    @media (min-width: $bp-tablet-min) {
      font-size: var(--font-size-ui);
    }
  }

  &--page {
    height: auto;
    aspect-ratio: 2 / 3;

    @media (min-width: $bp-tablet-min) {
      height: auto;
    }
  }

  &--page &__title {
    font-size: var(--font-size-section);
    -webkit-line-clamp: 5;
  }

  &__missing {
    position: absolute;
    bottom: var(--space-2);
    left: 50%;
    transform: translateX(-50%);

    font-size: var(--font-size-micro);
    letter-spacing: var(--letter-spacing-micro);
    color: var(--tint-ink);
    white-space: nowrap;
  }

  &__img {
    position: absolute;
    inset: 0;

    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__badge {
    position: absolute;
    top: var(--space-2);
    right: var(--space-2);

    padding: var(--space-1) var(--space-2);

    font-size: var(--font-size-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-ui);
    color: var(--color-text-default);

    background: var(--color-surface-default);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-pill);
  }

  &__featured,
  &__reading {
    position: absolute;
    left: var(--space-2);

    display: inline-flex;
    width: calc(var(--space-6) + var(--space-1));
    height: calc(var(--space-6) + var(--space-1));

    align-items: center;
    justify-content: center;

    background: var(--color-surface-default);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-pill);
  }

  &__featured {
    top: var(--space-2);
  }

  &__reading {
    bottom: var(--space-2);
  }

  &__star,
  &__wings {
    width: var(--icon-sm);
    height: var(--icon-sm);
    flex-shrink: 0;
  }

  &__star {
    color: var(--voice-mark);
  }

  &__wings {
    color: var(--voice-reading);
  }
}
</style>
