<template>
  <div
    ref="root"
    class="app-notice"
    :class="{ 'app-notice--dismissible': dismissible }"
    :role="live === 'off' ? undefined : live"
    :tabindex="takeFocus ? -1 : undefined"
  >
    <p class="app-notice__text">{{ text }}</p>
    <AppButton v-if="retry" size="md" @click="$emit('retry')">Tentar de novo</AppButton>
    <slot />
    <button
      v-if="dismissible"
      class="app-notice__dismiss"
      type="button"
      aria-label="Fechar o aviso"
      @click="$emit('dismiss')"
    >
      <BaseIcon name="times" aria-hidden="true" />
    </button>
  </div>
</template>

<script lang="ts" setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    text: string
    retry?: boolean
    live?: 'alert' | 'status' | 'off'
    takeFocus?: boolean
    dismissible?: boolean
    returnFocus?: () => HTMLElement | null | undefined
  }>(),
  { live: 'alert', takeFocus: false, dismissible: false, returnFocus: undefined },
)

defineEmits<{ retry: []; dismiss: [] }>()

const root = ref<HTMLElement | null>(null)

const holdFocus = (target: HTMLElement) => {
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1')
    target.setAttribute('data-focus-hold', '')
    target.addEventListener(
      'blur',
      () => {
        target.removeAttribute('tabindex')
        target.removeAttribute('data-focus-hold')
      },
      { once: true },
    )
  }
  target.focus({ preventScroll: true })
}

onMounted(() => {
  if (!props.takeFocus) return
  root.value?.scrollIntoView({ block: 'center' })
  root.value?.focus({ preventScroll: true })
})

onBeforeUnmount(() => {
  if (!root.value?.contains(document.activeElement)) return
  const target = props.returnFocus?.() ?? root.value.parentElement
  if (target) holdFocus(target)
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

  &--dismissible {
    position: relative;
    padding-right: calc(var(--touch-min) + var(--space-1));
  }

  &__text {
    margin: 0;
    font-size: var(--font-size-ui);
  }

  &__dismiss {
    position: absolute;
    top: 0;
    right: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--touch-min);
    min-height: var(--touch-min);
    padding: 0;
    border: none;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--alert-ink);
    cursor: pointer;
    transition: background var(--motion-transition-default);

    :deep(.base-icon) {
      width: var(--icon-sm);
      height: var(--icon-sm);
    }

    &:hover {
      background: var(--alert-line);
    }

    &:focus-visible {
      outline: 2px solid var(--color-border-focus);
      outline-offset: var(--focus-offset);
    }
  }
}
</style>
