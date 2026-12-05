<template>
  <RouterLink
    :to="{ name: 'account-achievements', hash: `#achievement-${content.target}` }"
    class="ach-notice notice-inverse"
    :aria-label="`${content.speech} Ver detalhes em Conquistas`"
    @click="emit('leave')"
    @pointerenter="pause"
    @pointerleave="resume"
    @focusin="pause"
    @focusout="resume"
  >
    <span class="ach-notice__coin">
      <AchievementMedal :difficulty="content.difficulty" earned size="lg" />
    </span>
    <span class="ach-notice__body">
      <span class="ach-notice__top">
        <span class="ach-notice__kind" :class="`ach-notice__kind--${content.many ? 'many' : content.difficulty}`">
          {{ content.title }}
        </span>
        <span class="ach-notice__go">
          Ver<span class="ach-notice__more"> detalhes</span>
          <BaseIcon name="arrow-right" aria-hidden="true" />
        </span>
      </span>
      <span class="ach-notice__name" :class="{ 'ach-notice__name--many': content.many }">{{ content.name }}</span>
    </span>
  </RouterLink>
</template>

<script lang="ts" setup>
import { onBeforeUnmount, onMounted } from 'vue'

import type { AchievementNoticeContent } from '@/data/achievements'

import AchievementMedal from '@/components/achievements/AchievementMedal.vue'

const HOLD_MS = 6000

defineProps<{
  content: AchievementNoticeContent
}>()

const emit = defineEmits<{ leave: [] }>()

let left = HOLD_MS
let startedAt = 0
let timer: ReturnType<typeof setTimeout> | undefined
let holds = 0

const resume = () => {
  holds = Math.max(0, holds - 1)
  if (holds > 0) return
  startedAt = Date.now()
  timer = setTimeout(() => emit('leave'), left)
}

const pause = () => {
  holds += 1
  if (holds > 1) return
  clearTimeout(timer)
  left -= Date.now() - startedAt
}

onMounted(() => {
  holds = 1
  resume()
})

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style lang="scss" scoped>
.ach-notice {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: var(--notice-w);
  min-width: var(--toast-min);
  max-width: calc(100dvw - var(--space-8));
  padding: var(--space-2) var(--space-6) var(--space-2) var(--space-2);
  border-radius: var(--radius-pill);

  @media (max-width: $bp-small-max) {
    padding-inline-end: var(--space-4);
  }
  box-shadow: var(--shadow-xl);
  text-decoration: none;
  pointer-events: auto;

  &:focus-visible {
    outline: 2px solid var(--color-border-focus);
    outline-offset: var(--focus-offset);
  }

  &__coin {
    position: relative;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 50%;

    :deep(.medal) {
      display: block;
      box-shadow: 0 0 0 1px var(--medal-ring);
    }
  }

  &__body {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    gap: var(--space-1);
  }

  &__top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);

    @media (max-width: $bp-small-max) {
      gap: var(--space-2);
    }
  }

  &__kind {
    font-size: var(--font-size-caption);
    font-weight: var(--font-weight-semibold);
    white-space: nowrap;

    &--copper {
      color: var(--medal-copper-face);
    }

    &--silver {
      color: var(--medal-silver-face);
    }

    &--gold {
      color: var(--medal-gold-face);
    }

    &--many {
      color: rgba(var(--color-surface-default-rgb), 0.78);
    }
  }

  &__go {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--font-size-caption);
    font-weight: var(--font-weight-semibold);
    color: rgba(var(--color-surface-default-rgb), 0.85);

    :deep(.base-icon) {
      width: var(--icon-sm);
      height: var(--icon-sm);
    }
  }

  &__more {
    @media (max-width: $bp-small-max) {
      display: none;
    }
  }

  &:hover &__go {
    color: var(--color-on-inverse);
    text-decoration: underline;
    text-underline-offset: var(--underline-offset);
  }

  &__name {
    overflow: hidden;
    font-size: var(--font-size-body-l);
    font-weight: var(--font-weight-semibold);
    line-height: var(--line-height-ui);
    text-overflow: ellipsis;
    white-space: nowrap;

    &--many {
      display: -webkit-box;
      font-size: var(--font-size-ui);
      white-space: normal;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    animation: notice-open var(--motion-notice-open) both;

    &__body {
      animation: notice-text var(--motion-notice-text) both;
    }

    &__coin::after {
      position: absolute;
      inset: 0;
      content: '';
      background: var(--medal-shine);
      transform: translateX(-120%);
      animation: medal-shine var(--motion-medal-shine) both;
    }
  }
}

@keyframes notice-open {
  0%,
  35% {
    clip-path: inset(0 calc(100% - var(--medal-lg) - 2 * var(--space-2)) 0 0 round var(--radius-pill));
  }

  100% {
    clip-path: inset(0 0 0 0 round var(--radius-pill));
  }
}

@keyframes notice-text {
  from {
    opacity: 0;
    transform: translateX(calc(-1 * var(--space-2)));
  }
}

@keyframes medal-shine {
  to {
    transform: translateX(120%);
  }
}
</style>
