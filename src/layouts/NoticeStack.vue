<template>
  <div ref="stack" class="notice-stack">
    <p class="visually-hidden" role="status" aria-live="polite">{{ spoken }}</p>
    <TransitionGroup name="notice-stack" tag="div" class="notice-stack__list">
      <template v-for="item in items" :key="item.key">
        <UpdateNotification v-if="item.kind === 'update'" class="notice-stack__item" />
        <AchievementNotice
          v-else-if="item.kind === 'achievement'"
          class="notice-stack__item"
          :content="item.content"
          @leave="achievementNotices.dismiss(item.id)"
        />
        <AppNotice
          v-else-if="item.kind === 'catalog'"
          class="notice-stack__item notice-stack__catalog"
          live="off"
          :text="item.text"
          :retry="canRetry"
          dismissible
          @retry="useApi().fetchBooks()"
          @dismiss="dismissedCatalog = item.key"
        />
        <p v-else class="notice-stack__item notice-stack__box notice-inverse">{{ item.text }}</p>
      </template>
    </TransitionGroup>
  </div>
</template>

<script lang="ts" setup>
import { useEventListener, useOnline, useResizeObserver } from '@vueuse/core'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { AchievementNoticeContent } from '@/data/achievements'

import { useBooksStore } from '@/stores'

import { useApi, useApiWait, useCatalogNotice, useToast } from '@/composables'
import { useAchievementNotices } from '@/composables/achievementNotices'
import { playAchievementSound } from '@/composables/achievementSound'
import { unlockScreenAchievement } from '@/composables/achievementSync'
import { UPDATE_TEXT, useUpdateNotice } from '@/composables/useUpdateNotice'

import UpdateNotification from '@/layouts/UpdateNotification.vue'

import AchievementNotice from '@/components/achievements/AchievementNotice.vue'

type BaseItem = { key: string; text: string; since: number; id?: number }
type Item =
  | (BaseItem & { kind: 'toast' | 'wait' | 'update' | 'catalog' })
  | (BaseItem & { kind: 'achievement'; id: number; content: AchievementNoticeContent })

const MAX_VISIBLE = 3
const WAIT_TEXT = 'Ainda carregando. Pode levar até um minuto.'
const HEIGHT_VAR = '--notice-stack-h'
const CLEAR_VAR = '--notice-stack-clear'

const toast = useToast()
const { isSlow } = useApiWait()
const update = useUpdateNotice()
const catalogNotice = useCatalogNotice()
const booksStore = useBooksStore()
const achievementNotices = useAchievementNotices()
const online = useOnline()
const canRetry = computed(() => online.value && !!booksStore.error)

const stack = ref<HTMLElement | null>(null)
const slowSince = ref(0)
const catalogSince = ref(0)
const dismissedCatalog = ref('')
const catalogKey = computed(() => `catalog-${online.value ? 'down' : 'offline'}`)

let stopListening: () => void = () => undefined

const achievementItems = computed<Item[]>(() =>
  achievementNotices.notices.value.map((notice) => ({
    key: `achievement-${notice.id}`,
    kind: 'achievement' as const,
    text: notice.content.speech,
    since: notice.since,
    id: notice.id,
    content: notice.content,
  })),
)

const all = computed<Item[]>(() => [
  ...achievementItems.value,
  ...toast.toasts.value.map((t) => ({
    key: `toast-${t.id}`,
    kind: 'toast' as const,
    text: t.text,
    since: t.since,
    id: t.id,
  })),
  ...(isSlow.value ? [{ key: 'wait', kind: 'wait' as const, text: WAIT_TEXT, since: slowSince.value }] : []),
  ...(catalogNotice.value && dismissedCatalog.value !== catalogKey.value
    ? [
        {
          key: catalogKey.value,
          kind: 'catalog' as const,
          text: catalogNotice.value,
          since: catalogSince.value,
        },
      ]
    : []),
  ...(update.isVisible.value
    ? [{ key: 'update', kind: 'update' as const, text: UPDATE_TEXT, since: update.since.value }]
    : []),
])
const items = computed(() => [...all.value].sort((a, b) => b.since - a.since))
const spoken = ref('')
let heard = new Set<string>()

const publishHeight = () => {
  const box = stack.value?.getBoundingClientRect()
  const height = box?.height ?? 0
  const root = document.documentElement.style
  root.setProperty(HEIGHT_VAR, height > 0 ? `calc(${Math.round(height)}px + var(--space-2))` : '0px')
  root.setProperty(CLEAR_VAR, box && height > 0 ? `${Math.round(window.innerHeight - box.top)}px` : '0px')
}

watch(
  isSlow,
  (slow) => {
    if (!slow) return
    slowSince.value = Date.now()
    void unlockScreenAchievement('patience')
  },
  { immediate: true },
)
watch(
  catalogNotice,
  (text, before) => {
    if (text && !before) catalogSince.value = Date.now()
    if (!text) dismissedCatalog.value = ''
  },
  { immediate: true },
)
watch(all, (list) => {
  const toasts = list.filter((item) => item.kind === 'toast').sort((a, b) => b.since - a.since)
  const room = Math.max(1, MAX_VISIBLE - (list.length - toasts.length))
  toasts.slice(room).forEach((item) => item.id !== undefined && toast.dismiss(item.id))
})
watch(
  items,
  async (list) => {
    const fresh = list.filter((item) => !heard.has(item.key))
    heard = new Set(list.map((item) => item.key))
    if (fresh.length === 0) return
    if (fresh.some((item) => item.kind === 'achievement')) playAchievementSound()
    spoken.value = ''
    await nextTick()
    spoken.value = [...fresh]
      .sort((a, b) => a.since - b.since || a.key.localeCompare(b.key))
      .map((item) => item.text)
      .join(' ')
  },
  { immediate: true },
)
useResizeObserver(stack, publishHeight)
useEventListener(window, 'resize', publishHeight)
onMounted(() => {
  stopListening = update.listen()
})
onBeforeUnmount(() => {
  stopListening()
  document.documentElement.style.removeProperty(HEIGHT_VAR)
  document.documentElement.style.removeProperty(CLEAR_VAR)
})
</script>

<style lang="scss" scoped>
.notice-stack {
  position: fixed;
  bottom: calc(var(--space-6) + env(safe-area-inset-bottom));
  left: 50%;
  z-index: var(--layer-notice);
  width: max-content;
  max-width: calc(100vw - 2 * var(--space-4));
  transform: translateX(-50%);
  pointer-events: none;

  @media (max-width: $bp-phone-max) {
    bottom: var(--above-tab-bar);
  }

  &__list {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
  }

  &__catalog {
    max-width: var(--measure);
    margin: 0;
    box-shadow: var(--shadow-lg);
    pointer-events: auto;
  }

  &__box {
    margin: 0;
    padding: var(--space-3) var(--space-5);

    font-size: var(--font-size-ui);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }
}

.notice-stack-enter-active,
.notice-stack-leave-active {
  transition:
    opacity var(--motion-transition-default),
    transform var(--motion-transition-default);
}

.notice-stack-enter-from,
.notice-stack-leave-to {
  opacity: 0;

  @media (prefers-reduced-motion: no-preference) {
    transform: translateY(var(--space-2));
  }
}
</style>
