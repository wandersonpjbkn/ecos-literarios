<template>
  <div class="update-banner">
    <span class="update-banner__text">{{ UPDATE_TEXT }}</span>
    <AppButton class="update-banner__btn" variant="primary" size="md" @click="reload">
      <BaseIcon name="reload" aria-hidden="true" />
      Atualizar
    </AppButton>
    <button class="update-banner__dismiss" type="button" aria-label="Fechar" @click="dismiss">
      <BaseIcon name="times" aria-hidden="true" />
    </button>
  </div>
</template>

<script lang="ts" setup>
import { UPDATE_TEXT, useUpdateNotice } from '@/composables/useUpdateNotice'

import AppButton from '@/components/ui/AppButton.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

const { reload, dismiss } = useUpdateNotice()
</script>

<style lang="scss" scoped>
.update-banner {
  --icn-size: var(--icon-sm);

  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  min-width: var(--toast-min);
  max-width: calc(100dvw - var(--space-8));

  background: var(--color-text-default);
  color: var(--color-on-inverse);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xl);
  pointer-events: auto;

  :deep(.base-icon) {
    width: var(--icn-size);
    height: var(--icn-size);
  }

  &__dismiss {
    display: inline-flex;
    padding: var(--space-2) var(--space-3);
    width: fit-content;
    min-width: var(--touch-min);
    min-height: var(--touch-min);
    border: none;
    border-radius: var(--radius-sm);
    background: rgba(var(--color-surface-default-rgb), 0.15);

    color: var(--color-on-inverse);

    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    transition:
      background var(--motion-transition-default),
      color var(--motion-transition-default);

    &:hover {
      background: rgba(var(--color-surface-default-rgb), 0.25);
      color: var(--color-on-inverse);
    }
  }

  &__text {
    flex: 1;
    font-size: var(--font-size-meta);

    @media (max-width: $bp-phone-max) {
      font-size: var(--font-size-caption);
    }
  }

  @media (max-width: $bp-phone-max) {
    --icn-size: var(--icon-xs);

    &__text {
      font-size: var(--font-size-caption);
    }
  }
}
</style>
