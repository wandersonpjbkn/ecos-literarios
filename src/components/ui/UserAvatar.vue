<template>
  <div class="avatar" :class="[`avatar--${kind}`, `avatar--${size}`]" :title="alt" aria-hidden="true">
    {{ initial }}
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    alt: string
    kind: 'person' | 'account'
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { size: 'lg' },
)

const initial = computed(() => props.alt?.trim().charAt(0).toUpperCase() || '?')
</script>

<style lang="scss" scoped>
.avatar {
  display: inline-flex;
  width: var(--avatar-lg);
  height: var(--avatar-lg);
  flex-shrink: 0;

  align-items: center;
  justify-content: center;

  font-size: var(--font-size-meta);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-ui);
  color: var(--color-text-secondary);

  background: var(--color-background-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-pill);

  &--sm {
    width: var(--avatar-sm);
    height: var(--avatar-sm);
    font-size: var(--font-size-micro);
  }

  &--md {
    width: var(--avatar-md);
    height: var(--avatar-md);
  }

  &--person {
    font-weight: var(--font-weight-bold);
    color: var(--voice-ink);
    background: var(--voice-soft);
    border-color: var(--voice-line);
  }
}
</style>
