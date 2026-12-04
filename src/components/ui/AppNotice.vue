<template>
  <div ref="root" class="app-notice" :role="live === 'off' ? undefined : live" :tabindex="takeFocus ? -1 : undefined">
    <p class="app-notice__text">{{ text }}</p>
    <AppButton v-if="retry" size="md" @click="$emit('retry')">Tentar de novo</AppButton>
    <slot />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'

const props = withDefaults(
  defineProps<{
    text: string
    retry?: boolean
    live?: 'alert' | 'status' | 'off'
    takeFocus?: boolean
  }>(),
  { live: 'alert', takeFocus: false },
)

defineEmits<{ retry: [] }>()

const root = ref<HTMLElement | null>(null)

onMounted(() => {
  if (!props.takeFocus) return
  root.value?.scrollIntoView({ block: 'center' })
  root.value?.focus({ preventScroll: true })
})
</script>

<style lang="scss" scoped>
.app-notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--alert-line);
  border-radius: var(--radius-lg);
  background: var(--alert-bg);
  color: var(--alert-ink);

  &:focus-visible {
    outline: 2px solid var(--color-border-focus);
    outline-offset: var(--focus-offset);
  }

  &__text {
    margin: 0;
    font-size: var(--font-size-ui);
  }
}
</style>
