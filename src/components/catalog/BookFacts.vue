<template>
  <dl class="facts">
    <div class="facts__item">
      <dt>Publicado em</dt>
      <dd :class="{ 'is-missing': !book.published_year }">{{ book.published_year || 'ninguém anotou' }}</dd>
    </div>
    <div class="facts__item">
      <dt>Páginas</dt>
      <dd :class="{ 'is-missing': !book.page_count }">{{ book.page_count || 'ninguém anotou' }}</dd>
    </div>
    <div v-if="book.publisher" class="facts__item">
      <dt>Editora</dt>
      <dd>{{ book.publisher }}</dd>
    </div>
  </dl>
</template>

<script lang="ts" setup>
import type { Book } from '@/types'

defineProps<{
  book: Book
}>()
</script>

<style lang="scss" scoped>
.facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);

  background: var(--color-surface-default);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);

  @media (min-width: $bp-tablet-min) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  &__item {
    min-width: 0;

    dt {
      font-size: var(--font-size-caption);
      color: var(--color-text-subtle);
    }

    dd {
      display: flex;
      min-height: var(--touch-min);
      margin: 0;
      align-items: center;
      font-size: var(--font-size-body);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-default);

      &.is-missing {
        font-weight: var(--font-weight-regular);
        color: var(--color-text-secondary);
      }
    }
  }
}
</style>
