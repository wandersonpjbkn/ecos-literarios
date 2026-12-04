<template>
  <div ref="root" class="action-menu">
    <BasePill
      ref="trigger"
      as="button"
      type="button"
      :tone="tone"
      size="lg"
      class="action-menu__trigger"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? menuId : undefined"
      :disabled="disabled || undefined"
      :busy="busy"
      @click="isOpen ? close() : open('checked')"
      @keydown="onTriggerKeydown"
    >
      <slot />
      <BaseIcon name="chevron" class="action-menu__chevron" :class="{ 'is-open': isOpen }" aria-hidden="true" />
    </BasePill>

    <ul
      v-if="isOpen"
      :id="menuId"
      ref="list"
      role="menu"
      class="action-menu__list panel-box float-panel option-list"
      @keydown="onListKeydown"
    >
      <li
        v-for="item in items"
        :key="item.key"
        role="none"
        class="action-menu__entry"
        :class="{ 'is-separated': item.separated }"
      >
        <RouterLink
          v-if="item.to"
          :to="item.to"
          role="menuitem"
          tabindex="-1"
          class="action-menu__item option-row"
          @click="close(false)"
          >{{ item.label }}</RouterLink
        >
        <button
          v-else
          type="button"
          :role="item.checked === undefined ? 'menuitem' : 'menuitemradio'"
          :aria-checked="item.checked === undefined ? undefined : item.checked"
          tabindex="-1"
          class="action-menu__item option-row"
          @click="choose(item.key)"
        >
          <BaseIcon
            v-if="item.checked !== undefined"
            name="check"
            class="option-check"
            :class="{ 'is-on': item.checked }"
            aria-hidden="true"
          />
          {{ item.label }}
        </button>
      </li>
    </ul>
  </div>
</template>

<script lang="ts" setup>
import { onClickOutside } from '@vueuse/core'
import { nextTick, ref, useId } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import BaseIcon from '@/components/ui/BaseIcon.vue'
import BasePill, { type PillTone } from '@/components/ui/BasePill.vue'

export interface ActionMenuItem {
  key: string
  label: string
  checked?: boolean
  to?: RouteLocationRaw
  separated?: boolean
}

const props = defineProps<{
  items: ActionMenuItem[]
  tone?: PillTone
  disabled?: boolean
  busy?: boolean
}>()

const emit = defineEmits<{ select: [key: string] }>()

const menuId = useId()
const isOpen = ref(false)

const root = ref<HTMLElement | null>(null)
const trigger = ref<{ $el: HTMLElement } | null>(null)
const list = ref<HTMLElement | null>(null)

const entries = () => [...(list.value?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]

const focusAt = (index: number) => {
  const all = entries()
  if (!all.length) return
  all[(index + all.length) % all.length]?.focus()
}

const open = async (start: 'checked' | 'first' | 'last') => {
  if (props.disabled || props.busy) return
  isOpen.value = true
  await nextTick()
  const all = entries()
  const checked = all.findIndex((el) => el.getAttribute('aria-checked') === 'true')
  focusAt(start === 'last' ? all.length - 1 : start === 'checked' && checked >= 0 ? checked : 0)
}

const close = (refocus = true) => {
  if (!isOpen.value) return
  isOpen.value = false
  if (refocus) trigger.value?.$el.focus()
}

const choose = (key: string) => {
  close()
  emit('select', key)
}

const onTriggerKeydown = (event: KeyboardEvent) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    open('checked')
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    open('last')
  }
}

const onListKeydown = (event: KeyboardEvent) => {
  const all = entries()
  const index = all.indexOf(document.activeElement as HTMLElement)
  const moves: Record<string, () => void> = {
    ArrowDown: () => focusAt(index + 1),
    ArrowUp: () => focusAt(index - 1),
    Home: () => focusAt(0),
    End: () => focusAt(all.length - 1),
    Escape: () => close(),
  }
  const move = moves[event.key]
  if (move) {
    event.preventDefault()
    if (event.key === 'Escape') event.stopPropagation()
    move()
  } else if (event.key === 'Tab') {
    close(false)
  }
}

onClickOutside(root, () => close(false))
</script>

<style lang="scss" scoped>
.action-menu {
  position: relative;
  display: flex;
  min-width: 0;

  &__trigger {
    width: 100%;
    min-width: 0;
  }

  &__chevron {
    transition: transform var(--motion-transition-default);

    &.is-open {
      transform: rotate(180deg);
    }
  }

  &__list {
    position: absolute;
    top: calc(100% + var(--space-1));
    left: 0;
    z-index: var(--layer-float);

    min-width: 100%;
  }

  &__entry.is-separated {
    margin-top: var(--space-1);
    padding-top: var(--space-1);
    border-top: 1px solid var(--color-border-default);
  }

  &__item {
    width: 100%;
    font-family: inherit;
    color: var(--color-text-default);
    text-align: left;
    text-decoration: none;
    white-space: nowrap;

    background: none;
    border: 0;

    &:hover,
    &:focus-visible {
      background: var(--color-background-subtle);
    }

    &:focus-visible {
      outline: 2px solid var(--color-border-focus);
      outline-offset: var(--focus-offset-inset);
    }

    &[aria-checked='true'] {
      font-weight: var(--font-weight-semibold);
      color: var(--color-action-default-hover);
    }
  }
}
</style>
