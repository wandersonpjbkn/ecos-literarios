<template>
  <component
    :is="as"
    class="pill"
    :class="[`pill--${tone}`, `pill--${size}`, { 'is-busy': busy }]"
    :aria-busy="busy || undefined"
    :aria-disabled="busy || undefined"
    @click.capture="holdWhileBusy"
  >
    <span v-if="busy" class="pill__spinner" aria-hidden="true" />
    <slot />
  </component>
</template>

<script lang="ts" setup>
import type { Component } from 'vue'

export type PillTone = 'primary' | 'neutral' | 'quiet' | 'soft' | 'outline' | 'ghost' | 'danger'

const props = withDefaults(
  defineProps<{
    as?: string | Component
    tone?: PillTone
    size?: 'md' | 'lg'
    busy?: boolean
  }>(),
  { as: 'span', tone: 'neutral', size: 'md', busy: false },
)

const holdWhileBusy = (event: MouseEvent) => {
  if (!props.busy) return
  event.preventDefault()
  event.stopImmediatePropagation()
}
</script>

<style lang="scss" scoped>
.pill {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);

  font-family: var(--font-family-body);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-ui);
  text-decoration: none;
  white-space: nowrap;

  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  cursor: pointer;
  transition:
    background-color var(--motion-transition-default),
    border-color var(--motion-transition-default),
    color var(--motion-transition-default);

  &:focus-visible {
    outline: 2px solid var(--color-border-focus);
    outline-offset: var(--space-1);
  }

  &:disabled,
  &[aria-disabled='true']:not([aria-busy='true']) {
    color: var(--color-text-subtle);
    background: var(--color-background-subtle);
    border-color: var(--color-border-default);
    cursor: not-allowed;
  }

  :deep(.base-icon) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }

  &--md {
    min-height: var(--touch-min);
    padding: 0 var(--space-4);
    font-size: var(--font-size-ui);
  }

  &--lg {
    min-height: var(--touch-cta);
    padding: 0 var(--space-5);
    font-size: var(--font-size-body);
  }

  &--primary:not(:disabled) {
    color: var(--color-on-action);
    background: var(--color-action-default);

    &:hover:not([aria-busy='true']) {
      background: var(--color-action-default-hover);
    }
  }

  &--neutral:not(:disabled) {
    color: var(--color-text-secondary);
    background: var(--color-surface-default);
    border-color: var(--color-border-strong);

    &:hover:not([aria-busy='true']) {
      color: var(--color-text-default);
      border-color: var(--color-action-border-subtle);
    }
  }

  &--quiet:not(:disabled) {
    color: var(--color-text-default);
    background: var(--color-surface-default);
    border-color: var(--color-border-default);

    &:hover:not([aria-busy='true']) {
      border-color: var(--color-action-border-subtle);
    }
  }

  &--soft:not(:disabled) {
    color: var(--color-action-default-hover);
    background: var(--color-action-background-subtle);
    border-color: var(--color-action-border-subtle);

    &:hover:not([aria-busy='true']) {
      border-color: var(--color-action-default);
    }
  }

  &--outline:not(:disabled) {
    color: var(--color-action-default);
    background: var(--color-surface-default);
    border-color: var(--color-action-border-subtle);

    &:hover:not([aria-busy='true']) {
      color: var(--color-action-default-hover);
      border-color: var(--color-action-default);
    }
  }

  &--danger:not(:disabled) {
    color: var(--danger-ink);
    background: var(--color-surface-default);
    border-color: var(--danger-line);

    &:hover:not([aria-busy='true']) {
      background: var(--danger-soft);
      border-color: var(--danger-ink);
    }
  }

  &--ghost:not(:disabled) {
    padding-inline: var(--space-2);
    color: var(--color-action-default);
    background: none;

    &:hover:not([aria-busy='true']) {
      color: var(--color-action-default-hover);
    }
  }
  &.is-busy {
    cursor: progress;

    :deep(.base-icon) {
      display: none;
    }
  }

  &__spinner {
    flex-shrink: 0;
    width: var(--icon-sm);
    height: var(--icon-sm);

    &::before {
      content: '';
      display: block;
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      border: 2px solid currentColor;
      border-top-color: transparent;
      border-radius: 50%;
      animation: pill-spin var(--motion-spin) linear infinite;
    }
  }

  &--primary.is-busy,
  &--soft.is-busy {
    color: var(--color-action-default-hover);
    background: var(--color-action-background-subtle);
    border-color: var(--color-action-border-subtle);
  }

  &--soft.is-busy {
    background: var(--color-background-subtle);
  }

  &--neutral.is-busy,
  &--quiet.is-busy,
  &--outline.is-busy,
  &--ghost.is-busy {
    color: var(--color-text-subtle);
    background: var(--color-surface-default);
    border-color: var(--color-border-default);
  }

  &--danger.is-busy {
    color: var(--danger-ink);
    background: var(--danger-soft);
    border-color: var(--danger-line);
  }
}

@keyframes pill-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
