<template>
  <div ref="root" class="reading" :aria-busy="pending || favoritePending">
    <div class="reading__row">
      <ActionMenu
        class="reading__status"
        :items="menuItems"
        :tone="status ? 'soft' : 'primary'"
        :disabled="!canWrite"
        :busy="pending"
        @select="onSelect"
      >
        <span v-if="pending">Salvando</span>
        <template v-else-if="status">
          <BaseIcon name="check" aria-hidden="true" />
          <span><span class="visually-hidden">Na sua lista: </span>{{ STATUS_LABEL[status] }}</span>
        </template>
        <span v-else>Quero ler ou lido</span>
      </ActionMenu>

      <BasePill
        ref="heart"
        as="button"
        type="button"
        size="lg"
        :tone="isFavorite ? 'soft' : 'neutral'"
        class="reading__favorite"
        aria-label="Favorito"
        title="Favorito"
        :aria-pressed="isFavorite"
        :aria-busy="favoritePending || undefined"
        :aria-disabled="favoritePending || undefined"
        :disabled="!canWrite || undefined"
        @click="onFavorite"
      >
        <BaseIcon
          :name="isFavorite ? 'heart' : 'heart-outline'"
          :class="{ 'is-waiting': favoritePending }"
          aria-hidden="true"
        />
      </BasePill>
    </div>

    <AppNotice v-if="error" take-focus :text="error" retry @retry="retryReading" />
    <AppNotice v-if="favoriteError" take-focus :text="favoriteError" retry @retry="retryFavorite" />
    <p v-if="countsLabel" class="reading__counts">{{ countsLabel }}</p>
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, toRef } from 'vue'

import type { ReadingStatus } from '@/types'

import { useFavorite, useReading } from '@/composables'

import ActionMenu, { type ActionMenuItem } from '@/components/ui/ActionMenu.vue'
import AppNotice from '@/components/ui/AppNotice.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'
import BasePill from '@/components/ui/BasePill.vue'

const STATUS_LABEL: Record<ReadingStatus, string> = { quero_ler: 'Quero ler', lido: 'Lido' }
const SHELF: Record<ReadingStatus, string> = { quero_ler: 'quero-ler', lido: 'lidos' }
const REMOVE = 'remove'

const props = defineProps<{
  bookId: string
}>()

const bookId = toRef(props, 'bookId')

const { status, counts, pending, error, canWrite, change, retry: retryReading } = useReading(bookId)
const {
  isFavorite,
  pending: favoritePending,
  error: favoriteError,
  toggle: toggleFavorite,
  retry: retryFavorite,
} = useFavorite(bookId)

const root = ref<HTMLElement | null>(null)
const heart = ref<{ $el: HTMLElement } | null>(null)

const isStatus = (key: string): key is ReadingStatus => key in STATUS_LABEL

const menuItems = computed<ActionMenuItem[]>(() => {
  const choices = (Object.keys(STATUS_LABEL) as ReadingStatus[]).map((key) => ({
    key,
    label: STATUS_LABEL[key],
    checked: status.value === key,
  }))
  if (!status.value) return choices
  return [
    ...choices,
    {
      key: 'shelf',
      label: 'Ver em Meus livros',
      to: { name: 'profile-books', query: { lista: SHELF[status.value] } },
      separated: true,
    },
    { key: REMOVE, label: 'Tirar da lista' },
  ]
})

const countsLabel = computed(() => {
  if (!counts.value) return ''
  const { quero_ler: want, lido: read } = counts.value
  return [
    want && plural(want, 'pessoa quer ler', 'pessoas querem ler'),
    read && plural(read, 'pessoa já leu', 'pessoas já leram'),
  ]
    .filter(Boolean)
    .join(' · ')
})

const lostFocus = () => !root.value?.contains(document.activeElement)

const onSelect = async (key: string) => {
  const next = key === REMOVE ? null : isStatus(key) ? key : undefined
  if (next === undefined || next === status.value) return
  await change(next)
  await nextTick()
  if (lostFocus()) root.value?.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus()
}

const onFavorite = async () => {
  await toggleFavorite()
  await nextTick()
  if (lostFocus()) heart.value?.$el.focus()
}

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
</script>

<style lang="scss" scoped>
.reading {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);

  &__row {
    display: flex;
    gap: var(--space-2);
  }

  &__status {
    flex: 1 1 auto;
  }

  &__favorite {
    width: var(--touch-cta);
    padding: 0;

    :deep(.base-icon) {
      width: var(--icon-lg);
      height: var(--icon-lg);
    }

    :deep(.base-icon.is-waiting) {
      animation: favorite-wait var(--motion-spin) ease-in-out infinite alternate;

      @media (prefers-reduced-motion: reduce) {
        opacity: var(--opacity-pending);
        animation: none;
      }
    }
  }

  &__counts {
    font-size: var(--font-size-meta);
    text-align: center;
    color: var(--color-text-subtle);
  }
}

@keyframes favorite-wait {
  to {
    opacity: var(--opacity-pending);
  }
}
</style>
