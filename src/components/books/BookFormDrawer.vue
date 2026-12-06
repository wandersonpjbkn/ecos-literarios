<template>
  <AppDrawer
    ref="drawer"
    :open="isOpen"
    :title="drawerTitle"
    :back="view !== 'form'"
    wide
    :initial-focus="focus === 'porque' ? '#bf-porque' : '#bf-titulo'"
    class="book-form-drawer"
    :return-focus="returnFocus"
    :may-close="mayLeave"
    @close="close"
    @back="goBack"
  >
    <Transition :name="motion">
      <BookDataSearch
        v-if="view === 'search'"
        ref="searchView"
        :status="dataSearch.status.value"
        :candidates="dataSearch.candidates.value"
        :source="dataSearch.source.value"
        :query="dataSearch.query.value"
        :error-message="dataSearch.errorMessage.value"
        @pick="pick"
        @search="dataSearch.search"
      />
      <BookDataCheck
        v-else-if="view === 'check' && picked"
        v-model="pickedFields"
        :candidate="picked"
        :current="baselineData"
      />
    </Transition>
    <Transition :name="motion">
      <form v-show="view === 'form'" class="book-form" @submit.prevent="handleSubmit">
        <section class="form-section" aria-labelledby="bf-essential">
          <h3 id="bf-essential" class="form-section__title">O essencial</h3>
          <p class="form-section__text">Só isto é preciso para o livro entrar no catálogo.</p>

          <div v-if="claimOffer" class="claim-offer" role="status">
            <p class="claim-offer__text">
              O nome "{{ claimOffer }}" já está no catálogo. É você? Se for, vincule esse nome e esses livros passam a
              ser seus.
            </p>
            <AppNotice v-if="claimError" take-focus :text="claimError" />
            <div class="claim-offer__actions">
              <AppButton size="md" :busy="claiming" @click="claimOfferedName">
                {{ claiming ? 'Vinculando' : 'Vincular este nome' }}
              </AppButton>
              <AppButton variant="ghost" size="md" :disabled="claiming" @click="dismissClaimOffer">
                Não sou eu, continuar
              </AppButton>
            </div>
          </div>
          <div class="form-grid">
            <AppField
              id="bf-titulo"
              v-model="form.titulo"
              trim
              class="form-grid__full"
              label="Título"
              :disabled="isSaving"
              autocomplete="off"
            />
            <AppField label="Autores">
              <template #default="{ labelId }">
                <MultiSelect
                  label="Escolher autores"
                  :labelledby="labelId"
                  :options="authorOptions"
                  :selected="form.authors"
                  :multiple="true"
                  :searchable="true"
                  :create-label="canCreate('autores') ? createLabel('autor') : undefined"
                  @toggle="toggleAuthor"
                  @create="pickNewAuthor"
                  @clear="form.authors = []"
                />
              </template>
            </AppField>
            <AppField label="Formato">
              <template #default="{ labelId }">
                <MultiSelect
                  label="Escolher o formato"
                  :labelledby="labelId"
                  :options="formatOptions"
                  :selected="form.midia"
                  :multiple="false"
                  :searchable="false"
                  @toggle="(v) => (form.midia = v)"
                />
              </template>
            </AppField>
            <AppField label="Gênero">
              <template #default="{ labelId }">
                <MultiSelect
                  label="Escolher o gênero"
                  :labelledby="labelId"
                  :options="genreOptions"
                  :selected="form.categoria"
                  :multiple="false"
                  :searchable="true"
                  :create-label="canCreate('categorias') ? createLabel('gênero') : undefined"
                  @toggle="(v) => (form.categoria = v)"
                  @create="pickNewGenre"
                />
              </template>
            </AppField>
            <AppField v-if="!isMemberScope" label="Mencionado por" hint="Quem falou do livro no grupo.">
              <template #default="{ labelId, describedBy }">
                <MultiSelect
                  label="Escolher quem mencionou"
                  :labelledby="labelId"
                  :aria-describedby="describedBy"
                  :options="personOptions"
                  :selected="form.person"
                  :multiple="false"
                  :searchable="true"
                  :create-label="canAddName ? newNameLabel : undefined"
                  @toggle="(v) => (form.person = v)"
                  @create="(typed) => (form.person = `${NEW_NAME}${typed}`)"
                />
              </template>
            </AppField>
            <AppNotice v-if="peopleError" class="form-grid__full" :text="peopleError" retry @retry="loadPeople" />
            <AppField
              id="bf-porque"
              v-model="form.porque"
              trim
              class="form-grid__full"
              label="Comentário"
              hint="Os comentários aparecem no eco da semana, no catálogo."
              multiline
              :rows="3"
              :disabled="isSaving"
            />
            <BookDataLine
              v-if="canSearchData"
              ref="dataLine"
              class="form-grid__full"
              :can-search="!!form.titulo.trim() && form.authors.length > 0"
              :editing="isEditMode"
              :has-cover="!!form.cover_url"
              :has-synopsis="!!form.synopsis"
              :cover-url="form.cover_url || undefined"
              :chosen="chosenLabels"
              @search="openSearch"
              @undo="undoChoice"
            />
          </div>
        </section>

        <section v-if="canFeature || canMarkReading" class="form-section" aria-labelledby="bf-special">
          <h3 id="bf-special" class="form-section__title">Especial</h3>
          <div class="form-grid">
            <div v-if="canFeature" class="form-grid__full special-option">
              <CheckRow
                label="Destaque do clube"
                aria-describedby="bf-featured-hint"
                :checked="form.featured"
                :disabled="isSaving"
                @change="form.featured = !form.featured"
              />
              <p id="bf-featured-hint" class="special-option__hint">
                Livro que marcou o clube. Ganha uma estrela na capa.
              </p>
            </div>
            <div v-if="canMarkReading" class="form-grid__full special-option">
              <CheckRow
                label="Leitura do encontro"
                aria-describedby="bf-reading-hint"
                :checked="form.clubReading"
                :disabled="isSaving"
                @change="toggleClubReading"
              />
              <p id="bf-reading-hint" class="special-option__hint">
                Livro lido em um encontro. Abre o mês e a nota do clube.
              </p>
            </div>
            <template v-if="canMarkReading && form.clubReading">
              <AppField label="Mês da leitura">
                <template #default="{ labelId }">
                  <MultiSelect
                    label="Escolher o mês"
                    :labelledby="labelId"
                    :options="MONTH_OPTIONS"
                    :selected="form.readingMonth"
                    :multiple="false"
                    :searchable="false"
                    @toggle="(v) => (form.readingMonth = v)"
                  />
                </template>
              </AppField>
              <AppField
                v-model="form.readingYear"
                trim
                label="Ano da leitura"
                type="number"
                min="0"
                step="1"
                :disabled="isSaving"
                autocomplete="off"
              />
              <StarRatingInput
                v-model="form.readingRating"
                class="form-grid__full"
                label="Nota do clube"
                :disabled="isSaving"
              />
            </template>
          </div>
        </section>

        <section class="form-section form-section--optional">
          <button
            type="button"
            class="form-section__toggle"
            :aria-expanded="showMore"
            aria-controls="bf-more"
            @click="showMore = !showMore"
          >
            <span>Mais sobre o livro <span class="form-section__optional">(opcional)</span></span>
            <BaseIcon
              name="chevron"
              class="form-section__chevron"
              :class="{ 'is-open': showMore }"
              aria-hidden="true"
            />
          </button>

          <div v-show="showMore" id="bf-more" class="form-section__more">
            <div class="form-grid">
              <AppField label="Subgêneros" class="form-grid__full">
                <template #default="{ labelId }">
                  <MultiSelect
                    label="Escolher subgêneros"
                    :labelledby="labelId"
                    :options="subgenreOptions"
                    :selected="form.subgeneros"
                    :multiple="true"
                    :searchable="true"
                    :create-label="canCreate('subgeneros') ? createLabel('subgênero') : undefined"
                    @toggle="toggleSubgenre"
                    @create="pickNewSubgenre"
                    @clear="form.subgeneros = []"
                  />
                </template>
              </AppField>
              <AppField
                v-model="form.synopsis"
                trim
                class="form-grid__full"
                label="Sinopse"
                multiline
                :rows="4"
                :disabled="isSaving"
              />
              <AppField
                v-model="form.published_year"
                trim
                label="Ano de publicação"
                type="number"
                min="0"
                step="1"
                :disabled="isSaving"
                autocomplete="off"
              />
              <AppField
                v-model="form.page_count"
                trim
                label="Páginas"
                type="number"
                min="0"
                step="1"
                :disabled="isSaving"
                autocomplete="off"
              />
              <AppField
                v-model="form.isbn"
                trim
                label="ISBN"
                placeholder="978-…"
                :maxlength="17"
                :disabled="isSaving"
                autocomplete="off"
              />
              <AppField v-model="form.publisher" trim label="Editora" :disabled="isSaving" autocomplete="off" />
              <AppField
                v-model="form.cover_url"
                trim
                class="form-grid__full"
                label="Endereço da capa"
                type="url"
                placeholder="https://…"
                :disabled="isSaving"
                autocomplete="off"
              />
            </div>
          </div>
        </section>
      </form>
    </Transition>

    <template v-if="view === 'check'" #footer>
      <div class="drawer-footer">
        <p v-if="!pickedFields.length" class="drawer-footer__missing" role="status">
          Marque pelo menos um dado para usar.
        </p>
        <div class="drawer-footer__actions">
          <AppButton size="md" @click="goBack">Escolher outro</AppButton>
          <AppButton variant="primary" size="md" :disabled="!pickedFields.length" @click="useChoice">
            Usar estes dados
          </AppButton>
        </div>
      </div>
    </template>
    <template v-else-if="view === 'form'" #footer>
      <div class="drawer-footer">
        <AppNotice v-if="error" class="drawer-footer__notice" take-focus :text="error">
          <AppButton v-if="existingBook" size="md" @click="seeExistingBook">Ver o livro</AppButton>
        </AppNotice>
        <p v-if="success" class="drawer-footer__success" role="status">{{ success }}</p>

        <div class="drawer-footer__actions">
          <AppButton size="md" :disabled="isSaving" @click="cancel">Cancelar</AppButton>
          <AppButton variant="primary" size="md" :disabled="isAdded || !isValid" :busy="isSaving" @click="handleSubmit">
            {{ isSaving ? 'Salvando' : isEditMode ? 'Salvar alterações' : 'Adicionar o livro' }}
          </AppButton>
        </div>
        <p v-if="missingText" class="drawer-footer__missing" aria-live="polite">{{ missingText }}</p>

        <div v-if="canRemove" class="drawer-footer__remove">
          <AppButton variant="danger" size="md" :disabled="isSaving" @click="openRemove">
            <BaseIcon name="trash" aria-hidden="true" />
            Remover este livro do acervo
          </AppButton>
        </div>
      </div>
    </template>
  </AppDrawer>

  <ConfirmModal
    v-model="leaving.open"
    destructive
    :title="isEditMode ? 'Sair sem salvar as alterações?' : 'Sair sem adicionar o livro?'"
    :description="
      isEditMode
        ? 'As mudanças que você fez neste livro serão perdidas.'
        : 'O que você preencheu, inclusive a capa e os dados escolhidos, será perdido.'
    "
    :confirm-label="isEditMode ? 'Sair sem salvar' : 'Sair sem adicionar'"
    :cancel-label="isEditMode ? 'Continuar editando' : 'Continuar preenchendo'"
    @confirm="answerLeaving(true)"
    @cancel="answerLeaving(false)"
  />
  <ConfirmModal
    v-model="removal.open"
    destructive
    :title="`Remover &quot;${book?.titulo}&quot;?`"
    description="O livro sai do catálogo e das listas de quem guardou. Não é possível desfazer."
    confirm-label="Remover o livro"
    busy-label="Removendo"
    :error="removal.error"
    :loading="removal.loading"
    @confirm="remove"
    @cancel="removal.open = false"
  />
</template>

<script lang="ts" setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'

import { joinWords } from '@/data/words'
import type { BookCandidate, BookPayload, ClubReading } from '@/types'

import { useAuthStore, usePermissionsStore } from '@/stores'

import { useEntityCrud, useErrorReporter, useToast } from '@/composables'
import { reloadAccount } from '@/composables/accountSync'
import { reloadAchievements } from '@/composables/achievementSync'
import { DuplicateBookError, errorText, type ExistingBook } from '@/composables/apiError'
import {
  claimRegister,
  getPeople,
  removeBook,
  saveBook,
  setBookClubReading,
  setBookFeatured,
  useApi,
} from '@/composables/useApi'
import { useBackCloses } from '@/composables/useBackCloses'
import { useBookSearch } from '@/composables/useBookSearch'

import BookDataCheck, { type DataField } from '@/components/books/BookDataCheck.vue'
import BookDataLine from '@/components/books/BookDataLine.vue'
import BookDataSearch from '@/components/books/BookDataSearch.vue'
import AppDrawer from '@/components/ui/AppDrawer.vue'
import AppField from '@/components/ui/AppField.vue'
import CheckRow from '@/components/ui/CheckRow.vue'
import ConfirmModal from '@/components/ui/ConfirmModal.vue'
import MultiSelect from '@/components/ui/MultiSelect.vue'
import StarRatingInput from '@/components/ui/StarRatingInput.vue'

const USER = 'user:'
const NAME = 'name:'
const NEW_NAME = 'new:'
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => {
  const label = new Date(2000, index, 1).toLocaleDateString('pt-BR', { month: 'long' })
  return { label: label.charAt(0).toUpperCase() + label.slice(1), value: String(index + 1).padStart(2, '0') }
})

const props = defineProps<{
  book: BookPayload | null
  isOpen: boolean
  title?: string
  focus?: 'porque'
  returnFocus?: () => HTMLElement | null | undefined
}>()

const emit = defineEmits<{
  close: []
  saved: []
  removed: [id: string]
}>()

const permissions = usePermissionsStore()

const auth = useAuthStore()

const authors = useEntityCrud({ resource: 'autores' })
const formats = useEntityCrud({ resource: 'midias' })
const genres = useEntityCrud({ resource: 'categorias' })
const subgenres = useEntityCrud({ resource: 'subgeneros' })

const isSaving = ref(false)
const isAdded = ref(false)
const error = ref('')
const success = ref('')

const form = reactive({
  titulo: '',
  authors: [] as string[],
  midia: '',
  categoria: '',
  subgeneros: [] as string[],
  person: '',
  porque: '',
  isbn: '',
  publisher: '',
  cover_url: '',
  synopsis: '',
  page_count: '',
  published_year: '',
  featured: false,
  clubReading: false,
  readingMonth: '',
  readingYear: '',
  readingRating: null as number | null,
})

const showMore = ref(false)

const removal = reactive({ open: false, loading: false, error: '' })
const drawer = ref<InstanceType<typeof AppDrawer> | null>(null)

const openedAs = ref('')
const takeSnapshot = () => (openedAs.value = JSON.stringify(form))
const isDirty = computed(() => JSON.stringify(form) !== openedAs.value)
const leaving = reactive({ open: false })
let leavingAnswer: Promise<boolean> | null = null
let answerLeaving: (stay: boolean) => void = () => undefined
const mayLeave = (): boolean | Promise<boolean> => {
  if (!isDirty.value || isSaving.value) return !isDirty.value
  leavingAnswer ??= new Promise<boolean>((resolve) => {
    leaving.open = true
    answerLeaving = (leave) => {
      leaving.open = false
      leavingAnswer = null
      resolve(leave)
    }
  })
  return leavingAnswer
}
const cancel = async () => {
  if (await mayLeave()) close()
}

const router = useRouter()
const showSaveError = (e: unknown) => {
  error.value = errorText(e, 'Não foi possível salvar. Tente de novo.')
  if (e instanceof DuplicateBookError) existingBook.value = e.book
  else useErrorReporter().captureException(e, { context: 'BookFormDrawer.submit' })
}
const existingBook = ref<ExistingBook | null>(null)
const seeExistingBook = async () => {
  const target = existingBook.value
  if (!target || !(await mayLeave())) return
  await nextTick()
  await nextTick()
  drawer.value?.closeThen(() => router.push({ name: 'catalog-book-details', params: { id: target._id } }))
}

const people = ref<{ user_id: string | null; name: string }[]>([])
const initialPerson = ref('')
const initialFeatured = ref(false)
const initialReading = ref<ClubReading | null>(null)
const currentAccount = ref<{ value: string; label: string } | null>(null)

const peopleError = ref('')

const claimDismissed = ref(false)
const claiming = ref(false)
const claimError = ref('')

let closeTimer: ReturnType<typeof setTimeout> | undefined

const isMemberScope = computed(() => !permissions.can('books', 'update'))
const canFeature = computed(() => !isMemberScope.value && permissions.can('featured', 'update'))
const canMarkReading = computed(() => !isMemberScope.value && permissions.can('clubReading', 'update'))
const canSearchData = computed(() => permissions.can('books', 'create') || permissions.can('books', 'update'))

const isEditMode = computed(() => !!props.book)
const canRemove = computed(() => isEditMode.value && !isMemberScope.value && permissions.can('books', 'delete'))

const missingText = computed(() => {
  const missing = [
    !form.titulo.trim() && 'o título',
    !form.authors.length && 'o autor',
    !form.midia && 'o formato',
    !form.categoria && 'o gênero',
    ...readingMissing.value,
  ].filter(Boolean) as string[]
  if (!missing.length) return ''
  return `${missing.length === 1 ? 'Falta' : 'Faltam'} ${joinWords(missing)}.`
})

const readingMissing = computed(() =>
  canMarkReading.value && form.clubReading
    ? [!form.readingMonth && 'o mês da leitura', !/^\d{4}$/.test(form.readingYear) && 'o ano da leitura'].filter(
        (part): part is string => !!part,
      )
    : [],
)

const isValid = computed(
  () =>
    form.titulo.trim().length > 0 &&
    form.authors.length > 0 &&
    form.midia.length > 0 &&
    form.categoria.length > 0 &&
    !readingMissing.value.length,
)

const canAddName = computed(() => permissions.can('claim', 'create'))

const personOptions = computed(() => {
  const options = people.value.map((p) => ({
    label: p.name,
    value: p.user_id ? `${USER}${p.user_id}` : `${NAME}${p.name}`,
  }))
  const current = currentAccount.value
  if (current && !options.some((o) => o.value === current.value)) options.push(current)
  if (form.person.startsWith(NEW_NAME))
    options.push({ label: `${form.person.slice(NEW_NAME.length)} (nome novo)`, value: form.person })
  return options
})

const claimOffer = computed(() =>
  !isEditMode.value && !isMemberScope.value && !claimDismissed.value ? permissions.claimMatch : null,
)

const canCreate = (resource: 'autores' | 'categorias' | 'subgeneros') => permissions.can(resource, 'create')
const createLabel = (word: string) => (typed: string) => `Outro ${word}: ${typed}`
const withPending = (options: { label: string; value: string }[], picked: string[], word: string) => [
  ...options,
  ...picked
    .filter((value) => value.startsWith(NEW_NAME))
    .map((value) => ({
      label: `${value.slice(NEW_NAME.length)} (${word} novo)`,
      value,
      match: value.slice(NEW_NAME.length),
    })),
]

const authorOptions = computed(() => withPending(toOptions(authors.items.value), form.authors, 'autor'))
const formatOptions = computed(() => toOptions(formats.items.value))
const genreOptions = computed(() => withPending(toOptions(genres.items.value), [form.categoria], 'gênero'))
const subgenreOptions = computed(() => withPending(toOptions(subgenres.items.value), form.subgeneros, 'subgênero'))

const openRemove = () => {
  removal.error = ''
  removal.open = true
}
const remove = async () => {
  const book = props.book
  if (!book) return
  removal.loading = true
  removal.error = ''
  try {
    await removeBook(book._id)
    removal.open = false
    useToast().show(`"${book.titulo}" removido.`)
    await nextTick()
    await nextTick()
    drawer.value?.closeThen(() => emit('removed', book._id))
  } catch (e) {
    removal.error = errorText(e, 'Não foi possível remover o livro. Tente de novo.')
    useErrorReporter().captureException(e, { context: 'BookFormDrawer.remove' })
  } finally {
    removal.loading = false
  }
}

const newNameLabel = (typed: string) => `Outro nome: ${typed}`

const personPayload = (): Record<string, string> => {
  if (form.person.startsWith(USER)) return { quem_user_id: form.person.slice(USER.length) }
  if (form.person.startsWith(NAME)) return { quem_nome: form.person.slice(NAME.length) }
  if (form.person.startsWith(NEW_NAME)) return { quem_nome: form.person.slice(NEW_NAME.length) }
  return {}
}

const loadPeople = async () => {
  peopleError.value = ''
  try {
    people.value = await getPeople()
  } catch (e) {
    peopleError.value = errorText(e, 'Não foi possível carregar a lista de pessoas. Tente de novo.')
    useErrorReporter().captureException(e, { context: 'BookFormDrawer.people' })
  }
}

const focusTitleField = () => nextTick(() => document.querySelector<HTMLElement>('#bf-titulo')?.focus())
const dismissClaimOffer = () => {
  claimDismissed.value = true
  focusTitleField()
}

const claimOfferedName = async () => {
  const name = permissions.claimMatch
  if (!name) return
  claiming.value = true
  claimError.value = ''
  try {
    await claimRegister(name)
    useToast().show(`Pronto: "${name}" é você no catálogo.`)
    await reloadAccount()
    reloadAchievements()
    useApi().fetchBooks()
    loadPeople()
    focusTitleField()
  } catch (e) {
    claimError.value = errorText(e, 'Não foi possível vincular o nome. Tente de novo.')
    useErrorReporter().captureException(e, { context: 'BookFormDrawer.claim' })
  } finally {
    claiming.value = false
  }
}

const toOptions = (items: Array<{ _id: string; nome: string }>) => items.map((i) => ({ label: i.nome, value: i._id }))

const toggleValue = (list: string[], value: string) => {
  const idx = list.indexOf(value)
  if (idx === -1) list.push(value)
  else list.splice(idx, 1)
}
const toggleAuthor = (value: string) => toggleValue(form.authors, value)
const toggleSubgenre = (value: string) => toggleValue(form.subgeneros, value)

const extractId = (field: string | { _id: string }): string => (typeof field === 'string' ? field : field._id)

const resetForm = (): void => {
  form.titulo = ''
  form.authors = []
  form.midia = ''
  form.categoria = ''
  form.subgeneros = []
  form.person = auth.user ? `${USER}${auth.user._id}` : ''
  currentAccount.value = auth.user ? { value: form.person, label: auth.user.name } : null
  form.porque = ''
  form.isbn = ''
  form.publisher = ''
  form.cover_url = ''
  form.synopsis = ''
  form.page_count = ''
  form.published_year = ''
  form.featured = false
  initialFeatured.value = false
  adoptReading(null)
}

const adoptOptional = (book: BookPayload): void => {
  form.isbn = book.isbn ?? ''
  form.publisher = book.publisher ?? ''
  form.cover_url = book.cover_url ?? ''
  form.synopsis = book.synopsis ?? ''
  form.page_count = book.page_count ? String(book.page_count) : ''
  form.published_year = book.published_year ? String(book.published_year) : ''
}

const populateForm = (book: BookPayload): void => {
  form.titulo = book.titulo
  form.authors = book.authors.map(extractId)
  form.midia = extractId(book.midia)
  form.categoria = extractId(book.categoria)
  form.subgeneros = book.subgeneros.map(extractId)
  form.person = book.quem_user_id ? `${USER}${book.quem_user_id._id}` : book.quem_nome ? `${NAME}${book.quem_nome}` : ''
  currentAccount.value = book.quem_user_id ? { value: form.person, label: book.quem_user_id.name } : null
  form.porque = book.porque ?? ''
  form.featured = book.featured === true
  initialFeatured.value = form.featured
  adoptReading(book.clubReading ?? null)
  adoptOptional(book)
}

const close = (): void => {
  clearTimeout(closeTimer)
  view.value = 'form'
  emit('close')
}

const DATA_LABELS: Record<DataField, string> = {
  cover_url: 'Capa',
  synopsis: 'Sinopse',
  publisher: 'Editora',
  page_count: 'Páginas',
  published_year: 'Ano',
  isbn: 'ISBN',
}
const DATA_FIELDS = Object.keys(DATA_LABELS) as DataField[]

const view = ref<'form' | 'search' | 'check'>('form')
const DEPTH = { form: 0, search: 1, check: 2 }
const motion = ref('view-forward')
watch(view, (now, before) => (motion.value = DEPTH[now] > DEPTH[before] ? 'view-forward' : 'view-back'), {
  flush: 'sync',
})
const dataSearch = useBookSearch()
const picked = ref<BookCandidate | null>(null)
const pickedIndex = ref(0)
const pickedFields = ref<DataField[]>([])
const choice = ref<{
  fields: DataField[]
  values: Partial<Record<DataField, string>>
  before: Partial<Record<DataField, string>>
  source: 'google' | 'openlibrary'
} | null>(null)
const openedIsbn = ref('')
const searchView = ref<InstanceType<typeof BookDataSearch> | null>(null)
const dataLine = ref<InstanceType<typeof BookDataLine> | null>(null)

const drawerTitle = computed(() => {
  if (view.value === 'search') return 'Capa e dados'
  if (view.value === 'check') return 'Conferir'
  return isEditMode.value ? 'Editar o livro' : 'Adicionar um livro'
})

const currentData = computed(
  () => Object.fromEntries(DATA_FIELDS.map((field) => [field, String(form[field] ?? '')])) as Record<DataField, string>,
)
const fromSearch = (field: DataField) =>
  !!choice.value?.fields.includes(field) && currentData.value[field] === choice.value.values[field]
const baselineData = computed(
  () =>
    Object.fromEntries(
      DATA_FIELDS.map((field) => [
        field,
        fromSearch(field) ? (choice.value!.before[field] ?? '') : currentData.value[field],
      ]),
    ) as Record<DataField, string>,
)
const chosenLabels = computed(() =>
  choice.value ? DATA_FIELDS.filter((f) => choice.value!.fields.includes(f)).map((f) => DATA_LABELS[f]) : [],
)
const candidateValue = (candidate: BookCandidate, field: DataField) => {
  const value = candidate[field]
  return value === undefined || value === null ? '' : String(value)
}

useBackCloses(
  () => props.isOpen && view.value !== 'form',
  () => (view.value = 'form'),
)
useBackCloses(
  () => props.isOpen && view.value === 'check',
  () => (view.value = 'search'),
)

const firstAuthorName = () => {
  const first = form.authors[0] ?? ''
  if (first.startsWith(NEW_NAME)) return first.slice(NEW_NAME.length)
  return authorOptions.value.find((one) => one.value === first)?.label ?? ''
}

watch(dataSearch.status, async () => {
  await nextTick()
  if (view.value !== 'form' && (!document.activeElement || document.activeElement === document.body))
    drawer.value?.focusTitle()
})

watch(view, async (now, before) => {
  await nextTick()
  if (now === 'search' && before === 'check') searchView.value?.focusCard(pickedIndex.value)
  else if (now === 'form' && before !== 'form' && props.isOpen) dataLine.value?.focus()
  else if (now !== 'form') drawer.value?.focusTitle()
  if (now !== 'form' && DEPTH[now] > DEPTH[before]) drawer.value?.scrollToTop()
})

const openSearch = () => {
  const typedIsbn = form.isbn && form.isbn !== openedIsbn.value && form.isbn !== choice.value?.values.isbn
  view.value = 'search'
  dataSearch.search({ title: form.titulo.trim(), author: firstAuthorName(), isbn: typedIsbn ? form.isbn : undefined })
}

const pick = (index: number) => {
  const candidate = dataSearch.candidates.value[index]
  if (!candidate) return
  picked.value = candidate
  pickedIndex.value = index
  pickedFields.value = DATA_FIELDS.filter((field) => candidateValue(candidate, field) && !baselineData.value[field])
  view.value = 'check'
}

const goBack = () => {
  view.value = view.value === 'check' ? 'search' : 'form'
}

const undoChoice = () => {
  if (!choice.value) return
  for (const field of choice.value.fields) if (fromSearch(field)) form[field] = choice.value.before[field] ?? ''
  choice.value = null
}

const useChoice = () => {
  const candidate = picked.value
  if (!candidate || !pickedFields.value.length) return
  undoChoice()
  const fields = [...pickedFields.value]
  const before = Object.fromEntries(fields.map((field) => [field, currentData.value[field]]))
  const values = Object.fromEntries(fields.map((field) => [field, candidateValue(candidate, field)]))
  for (const field of fields) form[field] = values[field]!
  choice.value = {
    fields,
    values,
    before,
    source: dataSearch.source.value === 'google_books' ? 'google' : 'openlibrary',
  }
  view.value = 'form'
}

const dataSources = () => {
  const chosen = choice.value
  if (!chosen) return {}
  return {
    ...(chosen.fields.includes('cover_url') && form.cover_url === chosen.values.cover_url
      ? { cover_source: chosen.source }
      : {}),
    ...(chosen.fields.includes('isbn') && form.isbn === chosen.values.isbn ? { isbn_source: 'search' } : {}),
  }
}

const optionalFields = () => {
  const fields: Record<string, string | number | null> = {
    isbn: form.isbn || null,
    publisher: form.publisher || null,
    cover_url: form.cover_url || null,
    synopsis: form.synopsis || null,
    page_count: positiveInt(form.page_count),
    published_year: positiveInt(form.published_year),
  }
  return isEditMode.value ? fields : Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null))
}

const positiveInt = (raw: string) => {
  const value = Number(raw)
  return Number.isInteger(value) && value > 0 ? value : null
}

const pickNewAuthor = (typed: string) => {
  const value = `${NEW_NAME}${typed}`
  if (!form.authors.includes(value)) form.authors.push(value)
}

const pickNewGenre = (typed: string) => {
  form.categoria = `${NEW_NAME}${typed}`
}

const pickNewSubgenre = (typed: string) => {
  const value = `${NEW_NAME}${typed}`
  if (!form.subgeneros.includes(value)) form.subgeneros.push(value)
}

type EntityList = ReturnType<typeof useEntityCrud>
const resolvePicked = async (list: EntityList, value: string) =>
  value.startsWith(NEW_NAME) ? (await list.findOrCreate(value.slice(NEW_NAME.length)))._id : value

const resolvePickedItems = async () => {
  for (const [index, value] of form.authors.entries()) form.authors[index] = await resolvePicked(authors, value)
  form.categoria = await resolvePicked(genres, form.categoria)
  for (const [index, value] of form.subgeneros.entries()) form.subgeneros[index] = await resolvePicked(subgenres, value)
}

const applyFeatured = async (bookId: string): Promise<string> => {
  if (!canFeature.value || form.featured === initialFeatured.value) return ''
  try {
    await setBookFeatured(bookId, form.featured)
    initialFeatured.value = form.featured
    return ''
  } catch (e) {
    useErrorReporter().captureException(e, { context: 'BookFormDrawer.featured' })
    return isEditMode.value
      ? 'O livro foi salvo, mas o destaque não. Tente de novo.'
      : 'O livro foi adicionado, mas o destaque não. Abra o livro para marcar de novo.'
  }
}

const readingPayload = (): ClubReading | null =>
  form.clubReading ? { month: `${form.readingYear}-${form.readingMonth}`, rating: form.readingRating } : null

const readingFields = (reading: ClubReading | null) => {
  const [year = '', month = ''] = reading?.month.split('-') ?? []
  return { clubReading: !!reading, readingMonth: month, readingYear: year, readingRating: reading?.rating ?? null }
}

const adoptReading = (reading: ClubReading | null): void => {
  Object.assign(form, readingFields(reading))
  initialReading.value = reading
}

const toggleClubReading = () => {
  form.clubReading = !form.clubReading
  if (form.clubReading && !form.readingYear) form.readingYear = String(new Date().getFullYear())
}

const applyClubReading = async (bookId: string): Promise<string> => {
  const reading = readingPayload()
  if (!canMarkReading.value || JSON.stringify(reading) === JSON.stringify(initialReading.value)) return ''
  try {
    await setBookClubReading(bookId, reading)
    initialReading.value = reading
    return ''
  } catch (e) {
    useErrorReporter().captureException(e, { context: 'BookFormDrawer.clubReading' })
    return isEditMode.value
      ? 'O livro foi salvo, mas a leitura do encontro não. Tente de novo.'
      : 'O livro foi adicionado, mas a leitura do encontro não. Abra o livro para marcar de novo.'
  }
}

const unsavedSnapshot = () =>
  JSON.stringify({ ...form, featured: initialFeatured.value, ...readingFields(initialReading.value) })

const handleSubmit = async () => {
  if (!isValid.value || isAdded.value) return
  if (isMemberScope.value && !props.book) return

  isSaving.value = true
  error.value = ''
  existingBook.value = null
  success.value = ''

  try {
    await resolvePickedItems()
    const shared = {
      titulo: form.titulo,
      authors: form.authors,
      midia: form.midia,
      categoria: form.categoria,
      subgeneros: form.subgeneros,
      porque: form.porque,
      ...optionalFields(),
      ...dataSources(),
    }
    const person = !isMemberScope.value && form.person !== initialPerson.value ? personPayload() : {}
    const payload = { ...shared, ...person }
    const saved = await saveBook(payload, { id: props.book?._id, asOwner: isMemberScope.value })
    const afterSaveError = [await applyFeatured(saved._id), await applyClubReading(saved._id)].filter(Boolean).join(' ')

    if (afterSaveError) error.value = afterSaveError
    else success.value = isEditMode.value ? 'Livro atualizado.' : 'Livro adicionado.'
    choice.value = null
    takeSnapshot()
    if (afterSaveError && isEditMode.value) openedAs.value = unsavedSnapshot()
    emit('saved')
    reloadAchievements()

    if (!isEditMode.value) {
      isAdded.value = true
      if (!afterSaveError) closeTimer = setTimeout(close, 800)
    }
  } catch (e) {
    showSaveError(e)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  async (open) => {
    if (!open) return

    isAdded.value = false
    error.value = ''
    existingBook.value = null
    success.value = ''

    if (props.book) populateForm(props.book)
    else {
      resetForm()
      form.titulo = props.title?.trim() ?? ''
    }
    initialPerson.value = form.person
    openedIsbn.value = form.isbn
    choice.value = null
    dataSearch.reset()
    claimDismissed.value = false
    claimError.value = ''
    if (!isMemberScope.value) loadPeople()
    showMore.value =
      (!!props.book &&
        [form.synopsis, form.isbn, form.publisher, form.cover_url, form.page_count, form.published_year].some(
          Boolean,
        )) ||
      (!!props.book && form.subgeneros.length > 0)
    takeSnapshot()
  },
  { immediate: true },
)

onBeforeUnmount(() => clearTimeout(closeTimer))

onMounted(() => {
  authors.fetchAll()
  formats.fetchAll()
  genres.fetchAll()
  subgenres.fetchAll()
})
</script>

<style lang="scss" scoped>
.book-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.form-section {
  padding: var(--space-4);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);

  &__title {
    margin: 0 0 var(--space-3);
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);
  }

  &__text {
    margin: 0 0 var(--space-3);
    font-size: var(--font-size-ui);
    color: var(--color-text-secondary);
  }

  &__toggle {
    display: flex;
    width: 100%;
    min-height: var(--touch-min);
    align-items: center;
    justify-content: space-between;
    padding: 0;
    border: none;
    background: none;
    font-family: var(--font-family-body);
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);
    text-align: left;
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--color-border-focus);
      outline-offset: var(--focus-offset);
    }
  }

  &__optional {
    font-weight: var(--font-weight-regular);
    color: var(--color-text-subtle);
  }

  &__chevron {
    width: var(--icon-md);
    height: var(--icon-md);
    color: var(--color-text-subtle);
    transition: transform var(--motion-transition-default);

    &.is-open {
      transform: rotate(180deg);
    }
  }

  &__more {
    margin-top: var(--space-3);
  }
}

.special-option {
  display: flex;
  flex-direction: column;

  &__hint {
    margin: 0;
    padding-left: calc(var(--control-box) + var(--space-3));
    font-size: var(--font-size-meta);
    color: var(--color-text-subtle);
  }
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);

  &__full {
    grid-column: 1 / -1;
  }
}

.claim-offer {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  background: var(--color-background-subtle);

  &__text {
    margin: 0;
    font-size: var(--font-size-ui);
    color: var(--color-text-default);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
}

.drawer-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);

  &__notice {
    margin-bottom: 0;
  }

  &__missing {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--color-text-subtle);
    text-align: right;
  }

  &__success {
    margin: 0;
    font-size: var(--font-size-ui);
    color: var(--color-text-default);
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }

  &__remove {
    display: flex;
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border-default);
  }
}

@media (max-width: $bp-phone-max) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
  }

  .form-section {
    padding: var(--space-3);
  }

  .drawer-footer__actions {
    flex-direction: column-reverse;

    .app-button {
      width: 100%;
    }
  }

  .drawer-footer__remove .app-button {
    width: 100%;
  }
}

.view-forward-enter-active,
.view-back-enter-active {
  @media (prefers-reduced-motion: no-preference) {
    transition:
      transform var(--motion-view) ease-out,
      opacity var(--motion-view) ease-out;
  }
}

.view-forward-enter-from {
  opacity: 0;
  transform: translateX(var(--motion-view-shift));
}

.view-back-enter-from {
  opacity: 0;
  transform: translateX(calc(var(--motion-view-shift) * -1));
}
</style>
