<template>
  <li
    :id="`achievement-${row.achievement}`"
    class="ach-row panel-row"
    :class="{ 'is-arrived': highlighted }"
    tabindex="-1"
  >
    <div class="ach-row__text">
      <span class="ach-row__head">
        <span class="ach-row__name" :class="{ 'is-locked': !hasWon }">{{ row.name }}</span>
        <AppBadge v-if="isNew" tone="new">Nova</AppBadge>
        <AppBadge v-if="row.times">{{ row.times }} vezes</AppBadge>
      </span>
      <span class="ach-row__desc">{{ row.description }}</span>
      <span v-if="row.progress" class="ach-row__progress">
        <span class="ach-row__bar" aria-hidden="true">
          <span
            :style="{ width: `${Math.min(100, Math.round((row.progress.value / row.progress.threshold) * 100))}%` }"
          />
        </span>
        {{ row.progress.value }} de {{ row.progress.threshold }}
      </span>
    </div>
    <ul class="ach-row__medals" :aria-label="`Medalhas de ${row.name}`">
      <li v-for="medal in row.medals" :key="medal.key" class="ach-row__medal">
        <AchievementMedal
          :difficulty="medal.difficulty"
          :earned="medal.earned"
          :label="`${DIFFICULTY_LABEL[medal.difficulty]}, ${medal.earned ? 'ganha' : 'ainda não'}`"
        />
        <span class="ach-row__tier" aria-hidden="true">{{ DIFFICULTY_LABEL[medal.difficulty] }}</span>
      </li>
    </ul>
  </li>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

import { DIFFICULTY_LABEL, type AchievementRow } from '@/data/achievements'

import AchievementMedal from '@/components/achievements/AchievementMedal.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps<{
  row: AchievementRow
  isNew: boolean
  highlighted?: boolean
}>()

const hasWon = computed(() => props.row.medals.some((medal) => medal.earned))
</script>

<style lang="scss" scoped>
.ach-row {
  display: flex;
  min-height: var(--row-tall);
  align-items: flex-start;
  gap: var(--space-3);
  padding-block: var(--space-3);
  transition: background-color var(--motion-highlight) ease;

  &.is-arrived {
    background: var(--color-action-background-subtle);
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  @media (min-width: $bp-tablet-min) {
    align-items: center;
    gap: var(--space-4);
  }

  &__medals {
    display: flex;
    flex-shrink: 0;
    order: -1;
    width: calc(3 * var(--space-8) + 2 * var(--space-1));
    gap: var(--space-1);
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: $bp-tablet-min) {
      width: calc(3 * var(--medal-md) + 2 * var(--space-2));
      gap: var(--space-2);
    }
  }

  &__medal {
    display: flex;
    min-width: var(--medal-sm);
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);

    :deep(.medal) {
      --size: var(--medal-sm);
    }

    @media (min-width: $bp-tablet-min) {
      width: var(--medal-md);
      min-width: 0;

      :deep(.medal) {
        --size: var(--medal-md);
      }
    }
  }

  &__tier {
    font-size: var(--font-size-micro);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-subtle);
  }

  &__text {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    gap: var(--space-1);
  }

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  &__name {
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);

    &.is-locked {
      color: var(--color-text-secondary);
    }
  }

  &__desc {
    font-size: var(--font-size-meta);
    color: var(--color-text-secondary);
  }

  &__progress {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--font-size-caption);
    color: var(--color-text-subtle);
    white-space: nowrap;
  }

  &__bar {
    flex: 1;
    min-width: var(--space-8);
    max-width: var(--progress-w);
    height: var(--progress-h);
    overflow: hidden;
    border-radius: var(--radius-pill);
    background: var(--color-background-subtle);
    box-shadow: inset 0 0 0 1px var(--color-border-strong);

    > span {
      display: block;
      height: 100%;
      background: var(--color-action-default);
    }
  }
}
</style>
