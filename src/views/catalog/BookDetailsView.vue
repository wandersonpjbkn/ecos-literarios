<template>
  <div class="book-page" data-page="book">
    <PageStatus
      :loading="booksStore.loading && !book"
      :error="!book && !booksStore.books.length ? booksStore.error : null"
      :on-retry="retry"
      loading-text="Carregando o livro"
      what="o livro"
    />

    <EmptyState
      v-if="!booksStore.loading && !book && !(booksStore.error && !booksStore.books.length)"
      title-tag="h1"
      title="Não achamos esse livro"
      text="Ele pode ter saído do catálogo, ou o link chegou incompleto."
    >
      <AppButton variant="primary" :to="lastCatalog">Voltar ao catálogo</AppButton>
    </EmptyState>

    <template v-if="book">
      <div class="book-page__top">
        <RouterLink :to="lastList.path" class="book-page__back">
          <BaseIcon name="arrow-left" aria-hidden="true" />
          Voltar {{ lastList.label }}
        </RouterLink>
        <BookEditButton v-if="canEdit" :book-id="book.id" :disabled="!canWrite" />
      </div>
      <AppNotice v-if="editError" class="book-page__notice" take-focus :text="editError" retry @retry="retryEdit" />

      <div class="book-page__layout">
        <header class="book-page__head">
          <div class="book-page__badges">
            <FilterChip v-if="book.midia" :label="book.midia" :to="catalogLink('midia', book.midia)" />
            <FilterChip v-if="book.categoria" :label="genre" :to="catalogLink('categoria', book.categoria)" />
          </div>
          <h1 class="book-page__title">{{ book.titulo }}</h1>
          <p v-if="book.authors.length" class="book-page__authors">
            <template v-for="(author, index) in book.authors" :key="author">
              <RouterLink :to="catalogLink('authors', author)" class="book-page__author">{{ author }}</RouterLink
              >{{ separator(index) }}
            </template>
          </p>
          <p v-if="book.person" class="book-page__mention">
            <UserAvatar :alt="book.person" kind="person" size="sm" />
            mencionado por
            <RouterLink :to="catalogLink('person', book.person)" class="book-page__person">{{
              book.person
            }}</RouterLink>
          </p>
        </header>

        <aside class="book-page__side">
          <CoverBlock
            class="book-page__cover"
            size="page"
            :title="book.titulo"
            :genre="book.categoria"
            :format="book.midia"
            :cover-url="book.cover_url"
            :featured="book.featured"
            :club-reading="!!book.clubReading"
          />
          <ReadingActions :book-id="book.id" />
          <ShareButton :title="book.titulo" :path="bookPath" @shared="onShared" />
        </aside>

        <div class="book-page__main">
          <section aria-labelledby="comment-title">
            <h2 id="comment-title" class="book-page__section-title">Comentário</h2>
            <QuoteBlock
              class="book-page__section-body"
              :book-id="book.id"
              :text="book.porque"
              :person="book.person"
              :is-author="isOwner"
              :can-write="canWrite"
              :ask-link="askPerson"
            />
          </section>

          <section v-if="book.featured || book.clubReading" aria-labelledby="special-title">
            <h2 id="special-title" class="book-page__section-title">Especial</h2>
            <ul class="club-marks book-page__section-body">
              <li v-if="book.featured" class="club-marks__item">
                <FilterChip :label="FEATURED_OPTION" :to="catalogLink('special', FEATURED_OPTION)" />
              </li>
              <li v-if="book.clubReading" class="club-marks__item">
                <FilterChip :label="CLUB_READING_OPTION" :to="catalogLink('special', CLUB_READING_OPTION)" />
                <dl class="club-marks__reading">
                  <div>
                    <dt>Mês do encontro</dt>
                    <dd>{{ readingMonth }}</dd>
                  </div>
                  <div>
                    <dt>Nota do clube</dt>
                    <dd><StarRating :value="book.clubReading.rating" label="Nota do clube" /></dd>
                  </div>
                </dl>
              </li>
            </ul>
          </section>

          <section aria-labelledby="about-title">
            <h2 id="about-title" class="book-page__section-title">Sobre o livro</h2>
            <div class="book-page__about book-page__section-body">
              <BookFacts :book="book" />
              <BookFixLine v-if="!canEdit" :book="book" :ask-link="report" />

              <div v-if="book.synopsis">
                <p :id="synopsisId" class="book-page__synopsis" :class="{ 'is-collapsed': !synopsisOpen }">
                  {{ book.synopsis }}
                </p>
                <AppButton
                  v-if="synopsisIsLong"
                  variant="ghost"
                  size="md"
                  class="book-page__more"
                  :aria-expanded="synopsisOpen"
                  :aria-controls="synopsisId"
                  @click="synopsisOpen = !synopsisOpen"
                >
                  {{ synopsisOpen ? 'Mostrar menos' : 'Ler o resto' }}
                </AppButton>
              </div>

              <div v-if="book.subgenreNames.length">
                <h3 class="book-page__subtitle">Subgêneros</h3>
                <div class="book-page__chips">
                  <FilterChip
                    v-for="tag in book.subgenreNames"
                    :key="tag"
                    :label="tag"
                    :to="catalogLink('subgenres', tag)"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <WhereToFind class="book-page__where" :book="book" />
      </div>

      <section v-if="related.length" class="related" aria-labelledby="related-title">
        <div class="related__head">
          <h2 id="related-title" class="related__title">Outros de {{ genre }}</h2>
          <RouterLink :to="catalogLink('categoria', book.categoria)" class="related__all">
            Ver os {{ genreTotal }} de {{ genre }}
            <BaseIcon name="arrow-right" aria-hidden="true" />
          </RouterLink>
        </div>
        <div class="related__grid">
          <BookCard v-for="item in related" :key="item.id" :book="item" />
        </div>
      </section>

      <p v-if="coverPage" class="cover-credit">
        <a :href="coverPage" target="_blank" rel="noopener noreferrer" class="cover-credit__link"
          >A capa deste livro veio do Google Books<span class="visually-hidden">{{ ' (abre em outra aba)' }}</span
          ><BaseIcon name="external" class="cover-credit__arrow" aria-hidden="true"
        /></a>
        <PoweredByGoogle />
      </p>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { authorNames } from '@/data/authors'
import { googleBooksPage } from '@/data/googleBooks'
import type { Book } from '@/types'

import { useAuthStore, useBooksStore, usePermissionsStore } from '@/stores'

import {
  askGroupLink,
  CLUB_READING_OPTION,
  FEATURED_OPTION,
  reportLink,
  useApi,
  useBookForm,
  useCanWrite,
  useFilters,
  useLastCatalog,
  useLastList,
  usePageMeta,
} from '@/composables'
import { unlockScreenAchievement } from '@/composables/achievementSync'
import { watchMissingBook } from '@/composables/screenAchievements'

import BookCard from '@/components/books/BookCard.vue'
import BookEditButton from '@/components/books/BookEditButton.vue'
import CoverBlock from '@/components/books/CoverBlock.vue'
import BookFacts from '@/components/catalog/BookFacts.vue'
import BookFixLine from '@/components/catalog/BookFixLine.vue'
import QuoteBlock from '@/components/catalog/QuoteBlock.vue'
import ReadingActions from '@/components/catalog/ReadingActions.vue'
import ShareButton from '@/components/catalog/ShareButton.vue'
import WhereToFind from '@/components/catalog/WhereToFind.vue'
import FilterChip from '@/components/ui/FilterChip.vue'
import PageStatus from '@/components/ui/PageStatus.vue'
import PoweredByGoogle from '@/components/ui/PoweredByGoogle.vue'
import StarRating from '@/components/ui/StarRating.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'

const RELATED_COUNT = 6
const SYNOPSIS_COLLAPSE_CHARS = 420

const route = useRoute()
const router = useRouter()

const booksStore = useBooksStore()
const authStore = useAuthStore()

const permissions = usePermissionsStore()

const canWrite = useCanWrite()
const { error: editError, retryEdit, cancelEdit, lastChange } = useBookForm()

const lastCatalog = useLastCatalog()
const lastList = useLastList()
const { catalogLink } = useFilters()

const synopsisId = useId()

const synopsisOpen = ref(false)

const book = computed((): Book | undefined => booksStore.books.find((b) => String(b.id) === String(route.params.id)))

usePageMeta(
  computed(() => ({
    title: book.value?.titulo ?? 'Livro',
    description: book.value
      ? `${book.value.titulo} · ${authorNames(book.value.authors)}${book.value.person ? ` · mencionado por ${book.value.person}` : ''}`
      : '',
    type: 'article' as const,
  })),
)

const bookPath = computed(() =>
  book.value ? router.resolve({ name: 'catalog-book-details', params: { id: book.value.id } }).path : '',
)
const genre = computed(() => book.value?.categoria.replace(/-/g, ' ') ?? '')
const readingMonth = computed(() => {
  const month = book.value?.clubReading?.month
  if (!month) return ''
  const [year = 0, index = 1] = month.split('-').map(Number)
  return new Date(year, index - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
})
const coverPage = computed(() => googleBooksPage(book.value?.cover_url))

const separator = (index: number) => {
  const left = (book.value?.authors.length ?? 0) - 1 - index
  if (left > 1) return ', '
  return left === 1 ? ' e ' : ''
}

const isOwner = computed(() => !!book.value?.quem_user_id && book.value.quem_user_id === authStore.user?._id)

const canEdit = computed(() => permissions.canEditBook(book.value?.quem_user_id))

const askPerson = computed(() => ask(`${book.value?.person}, o que você acha de "${book.value?.titulo}"?`))

const synopsisIsLong = computed(() => (book.value?.synopsis?.length ?? 0) > SYNOPSIS_COLLAPSE_CHARS)

const sameGenre = computed(() => booksStore.books.filter((b) => b.categoria === book.value?.categoria))
const genreTotal = computed(() => sameGenre.value.length)
const related = computed(() => sameGenre.value.filter((b) => b.id !== book.value?.id).slice(0, RELATED_COUNT))

const retry = () => useApi().fetchBooks()

const onShared = () => {
  if (book.value) void unlockScreenAchievement('club_messenger', book.value.id)
}

watchMissingBook(
  computed(() => String(route.params.id)),
  computed(() => !!book.value),
)
watch(lastChange, (change) => {
  if (change?.kind === 'removed' && change.id === String(route.params.id)) router.push(lastList.value.path)
})

const ask = (message: string) => askGroupLink(message, bookPath.value)
const report = (message: string) => reportLink(message, bookPath.value)

watch(book, () => (synopsisOpen.value = !synopsisIsLong.value), { immediate: true })
onBeforeUnmount(cancelEdit)
</script>

<style lang="scss" scoped>
.book-page {
  max-width: var(--page-max);
  margin: 0 auto;
  padding: var(--space-4) var(--space-4) var(--space-14);

  @media (min-width: $bp-tablet-min) {
    padding: var(--space-6) var(--space-8) var(--space-24);
  }

  &__top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  &__notice {
    margin-top: var(--space-4);
  }

  &__back {
    display: inline-flex;
    min-height: var(--touch-min);
    align-items: center;
    gap: var(--space-2);

    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-action-default);
    text-decoration: none;
    border-radius: var(--radius-md);

    :deep(.base-icon) {
      width: var(--icon-sm);
      height: var(--icon-sm);
    }

    &:focus-visible {
      outline: 2px solid var(--color-border-focus);
      outline-offset: var(--focus-offset);
    }
  }

  &__layout {
    display: grid;
    margin-top: var(--space-4);
    grid-template-areas:
      'head'
      'side'
      'main'
      'where';
    gap: var(--space-6);

    @media (min-width: $bp-wide-min) {
      grid-template-columns: var(--cover-column) minmax(0, 1fr);
      grid-template-areas:
        'side head'
        'side main'
        'where main';
      grid-template-rows: auto auto 1fr;
      column-gap: var(--space-10);
      row-gap: var(--space-6);
    }
  }

  &__head {
    grid-area: head;
    min-width: 0;
  }

  &__badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__title {
    margin-top: var(--space-3);
    font-size: var(--font-size-display-m);
    line-height: var(--line-height-display);
    font-weight: var(--font-weight-bold);
    letter-spacing: var(--letter-spacing-display);
    color: var(--color-text-default);
    overflow-wrap: anywhere;

    @media (min-width: $bp-wide-min) {
      font-size: var(--font-size-display-l);
      line-height: var(--line-height-display);
    }
  }

  &__author,
  &__person {
    display: inline-flex;
    min-height: var(--touch-min);
    align-items: center;
    text-decoration: none;
    border-radius: var(--radius-sm);

    &:hover {
      text-decoration: underline;
      text-underline-offset: var(--underline-offset);
    }

    &:focus-visible {
      outline: 2px solid var(--color-border-focus);
      outline-offset: var(--focus-offset);
    }
  }

  &__authors {
    font-size: var(--font-size-section);
    color: var(--color-text-subtle);
  }

  &__author {
    font-size: var(--font-size-section);
    color: var(--color-action-default);
  }

  &__mention {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--font-size-ui);
    color: var(--color-text-subtle);
  }

  &__person {
    font-weight: var(--font-weight-semibold);
    color: var(--color-action-default);
  }

  &__side {
    grid-area: side;
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: var(--space-4);
  }

  &__cover {
    width: min(var(--cover-w-phone), 50%);
    margin: 0 auto;

    @media (min-width: $bp-wide-min) {
      width: 100%;
    }
  }

  &__where {
    grid-area: where;
    align-self: start;
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border-default);
  }

  &__main {
    grid-area: main;
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: var(--space-10);

    @media (min-width: $bp-tablet-min) {
      gap: var(--space-14);
    }
  }

  &__section-title {
    font-size: var(--font-size-section);
    font-weight: var(--font-weight-bold);
    letter-spacing: var(--letter-spacing-title);
    color: var(--color-text-default);
  }

  &__section-body {
    margin-top: var(--space-3);
  }

  &__about {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
  }

  &__subtitle {
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-default);
  }

  &__synopsis {
    font-size: var(--font-size-body);
    line-height: var(--line-height-text);
    color: var(--color-text-secondary);

    &.is-collapsed {
      display: -webkit-box;
      overflow: hidden;
      -webkit-line-clamp: 6;
      -webkit-box-orient: vertical;
    }
  }

  &__more {
    margin-top: var(--space-1);
    margin-left: calc(-1 * var(--space-2));
  }

  &__chips {
    display: flex;
    margin-top: var(--space-2);
    flex-wrap: wrap;
    gap: var(--space-2);
  }
}

.club-marks {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--color-border-default);

  &__item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-4) 0;
    border-bottom: 1px solid var(--color-border-default);
  }

  &__reading {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, max-content));
    column-gap: var(--space-6);
    row-gap: var(--space-3);
    margin: 0;

    @media (min-width: $bp-tablet-min) {
      column-gap: var(--space-10);
    }

    dt {
      font-size: var(--font-size-caption);
      color: var(--color-text-subtle);
    }

    dd {
      margin: var(--space-1) 0 0;
      font-size: var(--font-size-body);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-default);
    }
  }
}

.related {
  margin-top: var(--space-14);

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  &__title {
    font-size: var(--font-size-section);
    font-weight: var(--font-weight-bold);
    letter-spacing: var(--letter-spacing-title);
    color: var(--color-text-default);
  }

  &__all {
    display: inline-flex;
    min-height: var(--touch-min);
    align-items: center;
    gap: var(--space-1);

    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-action-default);
    text-decoration: none;

    :deep(.base-icon) {
      width: var(--icon-xs);
      height: var(--icon-xs);
    }

    &:focus-visible {
      outline: 2px solid var(--color-border-focus);
      outline-offset: var(--focus-offset);
      border-radius: var(--radius-sm);
    }
  }

  &__grid {
    display: grid;
    margin-top: var(--space-4);
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5) var(--space-3);

    @media (min-width: $bp-tablet-min) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    @media (min-width: $bp-desktop-wide-min) {
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: var(--space-8) var(--space-5);
    }
  }
}

.cover-credit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-10);

  font-size: var(--font-size-caption);
  color: var(--color-text-subtle);

  &__link {
    @include text-link;

    display: inline-flex;
    min-height: var(--touch-min);
    align-items: center;
    gap: var(--space-1);
  }

  &__arrow {
    width: var(--icon-xs);
    height: var(--icon-xs);
  }
}
</style>
