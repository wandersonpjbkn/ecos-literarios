<template>
  <p class="fix-line">
    <AppButton variant="ghost" size="md" class="app-button--ask" :href="askLink(question)">
      <BaseIcon name="whatsapp" aria-hidden="true" />
      {{ askLabel }}
    </AppButton>
  </p>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

import type { Book } from '@/types'

import AppButton from '@/components/ui/AppButton.vue'

const props = defineProps<{
  book: Book
  askLink: (message: string) => string
}>()

const missing = computed(() =>
  [!props.book.published_year && 'o ano', !props.book.page_count && 'o número de páginas'].filter(Boolean),
)

const lack = computed(() => `${missing.value.length > 1 ? 'Faltam' : 'Falta'} ${missing.value.join(' e ')}`)

const askLabel = computed(() =>
  missing.value.length ? `Pedir para completar ${missing.value.join(' e ')}` : 'Avisar sobre um erro',
)

const question = computed(() =>
  missing.value.length
    ? `${lack.value} em "${props.book.titulo}".`
    : `Achei algo para corrigir em "${props.book.titulo}".`,
)
</script>

<style lang="scss" scoped>
.fix-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;

  .app-button--ask {
    margin-left: calc(-1 * var(--space-2));
    max-width: 100%;
    flex-shrink: 1;
    white-space: normal;
    text-align: left;
  }
}
</style>
