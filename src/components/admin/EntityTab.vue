<template>
  <div class="entity-tab panel-box width-column">
    <div class="entity-tab__header">
      <p v-if="description" class="entity-tab__desc">{{ description }}</p>
      <AppButton v-if="canCreate && !isFormOpen" size="md" :disabled="crud.loading.value" @click="isFormOpen = true">
        Adicionar {{ singular }}
      </AppButton>
    </div>

    <form v-if="isFormOpen" class="entity-form" @submit.prevent="handleCreate">
      <AppField
        :id="`new-${resource}`"
        v-model="newName"
        trim
        class="entity-form__field"
        :label="`Nome do ${singular}`"
        :disabled="isCreating"
        :maxlength="60"
        autocomplete="off"
      />
      <div class="entity-form__actions">
        <AppButton size="md" :disabled="isCreating" @click="closeForm">Cancelar</AppButton>
        <AppButton type="submit" variant="primary" size="md" :disabled="!newName.trim()" :busy="isCreating">
          {{ isCreating ? 'Adicionando' : 'Adicionar' }}
        </AppButton>
      </div>
    </form>

    <AppNotice
      v-if="actionError"
      class="entity-notice"
      take-focus
      :text="actionError"
      :retry="!!retryAction"
      @retry="retryAction?.()"
    />

    <BaseSpinner v-if="crud.loading.value" class="entity-state">
      <p>Carregando os {{ title.toLowerCase() }}</p>
    </BaseSpinner>

    <AppNotice
      v-else-if="crud.error.value"
      class="entity-notice"
      :text="crud.error.value"
      retry
      @retry="crud.fetchAll()"
    />

    <EmptyState
      v-else-if="crud.items.value.length === 0"
      :title="`Nenhum ${singular} ainda`"
      :text="`Os ${title.toLowerCase()} adicionados aqui viram opção na ficha dos livros.`"
    >
      <AppButton v-if="canCreate && !isFormOpen" variant="primary" @click="isFormOpen = true">
        Adicionar {{ singular }}
      </AppButton>
    </EmptyState>

    <template v-else>
      <SearchBar
        v-if="crud.items.value.length >= 6"
        v-model="searchQuery"
        class="entity-search"
        :placeholder="`Buscar em ${title.toLowerCase()}`"
        :suggestions="[]"
        :total="crud.items.value.length"
        :filtered="filteredItems.length"
      />

      <EmptyState
        v-if="filteredItems.length === 0 && searchQuery"
        :title="`Nada com &quot;${searchQuery}&quot;`"
        :text="`Procuramos no nome de cada ${singular}.`"
      >
        <AppButton @click="searchQuery = ''">Apagar a busca</AppButton>
      </EmptyState>

      <ul v-else ref="list" class="entity-items" :aria-label="title">
        <li v-for="item in pageItems" :key="item._id" class="entity-row panel-row" tabindex="-1" data-list-item>
          <form v-if="editingId === item._id" class="entity-row__edit-form" @submit.prevent="handleUpdate">
            <span v-if="!canEdit" class="entity-row__name entity-row__edit-field">{{ item.nome }}</span>
            <AppField
              v-else
              :id="`edit-${item._id}`"
              v-model="editingName"
              trim
              hide-label
              class="entity-row__edit-field"
              :label="`Novo nome de ${item.nome}`"
              :disabled="isUpdating"
              :maxlength="60"
              autocomplete="off"
              @keydown.escape="cancelEdit"
            />
            <AppButton
              v-if="canEdit"
              type="submit"
              variant="primary"
              size="md"
              :disabled="isUpdating || !editingName.trim() || editingName.trim() === item.nome"
            >
              Salvar<span class="visually-hidden">{{ ' ' }}o novo nome de {{ item.nome }}</span>
            </AppButton>
            <AppButton size="md" :disabled="isUpdating" @click="cancelEdit">Cancelar</AppButton>
            <span v-if="canDelete" class="entity-row__remove">
              <AppButton
                variant="danger"
                size="md"
                :disabled="isUpdating"
                :busy="countingId === item._id"
                @click="confirmDelete(item)"
              >
                <BaseIcon name="trash" aria-hidden="true" />
                {{ countingId === item._id ? 'Abrindo' : `Remover este ${singular}` }}
              </AppButton>
            </span>
          </form>

          <template v-else>
            <span class="entity-row__name">{{ item.nome }}</span>
            <div class="entity-row__actions">
              <AppButton v-if="canEdit || canDelete" size="md" :disabled="!!editingId" @click="startEdit(item)">
                <BaseIcon name="pencil" aria-hidden="true" />
                Editar<span class="visually-hidden">{{ ' ' }}{{ item.nome }}</span>
              </AppButton>
            </div>
          </template>
        </li>
      </ul>

      <ListFooter
        v-if="filteredItems.length"
        :shown="pageItems.length"
        :total="filteredItems.length"
        :next-batch="nextBatch"
        @more="more(list)"
      />
    </template>

    <ConfirmModal
      v-model="deleteModal.open"
      :title="deleteModal.title"
      destructive
      :description="removeHint"
      :confirm-label="`Remover o ${singular}`"
      busy-label="Removendo"
      :error="deleteModal.error"
      :loading="isDeleting"
      :return-focus="() => list?.querySelector<HTMLElement>('[data-list-item]')"
      @confirm="handleDelete"
      @cancel="deleteModal.open = false"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount, reactive, shallowRef } from 'vue'

import { counted } from '@/data/words'
import type { SupportEntity, TabConfig } from '@/types'

import { usePermissionsStore } from '@/stores'

import { useEntityCrud, useErrorReporter, useToast } from '@/composables'
import { errorText } from '@/composables/apiError'
import { getSubgenreUsage } from '@/composables/useApi'
import { useLoadMore } from '@/composables/useLoadMore'

import AppButton from '@/components/ui/AppButton.vue'
import AppField from '@/components/ui/AppField.vue'
import AppNotice from '@/components/ui/AppNotice.vue'
import ConfirmModal from '@/components/ui/ConfirmModal.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ListFooter from '@/components/ui/ListFooter.vue'
import SearchBar from '@/components/ui/SearchBar.vue'

const props = defineProps<{
  resource: TabConfig['resource']
  title: string
  singular: string
  description?: string
}>()

const permissions = usePermissionsStore()

const crud = useEntityCrud({ resource: props.resource })
const toast = useToast()

const list = ref<HTMLElement | null>(null)
const isFormOpen = ref(false)
const isCreating = ref(false)
const isUpdating = ref(false)
const isDeleting = ref(false)
const editingId = ref<string | null>(null)
const editingName = ref('')
const newName = ref('')
const searchQuery = ref('')
const actionError = ref('')
const countingId = ref<string | null>(null)
const retryAction = shallowRef<(() => void) | null>(null)

const deleteModal = reactive({ open: false, title: '', error: '', targetId: '', usage: 0 })

let clickOutsideTimer: ReturnType<typeof setTimeout> | null = null

const canCreate = computed(() => permissions.can(props.resource, 'create'))
const canEdit = computed(() => permissions.can(props.resource, 'update'))
const canDelete = computed(() => permissions.can(props.resource, 'delete'))

const removeHint = computed(() => {
  if (props.resource !== 'subgeneros') return `Só é possível remover se nenhum livro usar este ${props.singular}.`
  if (!deleteModal.usage) return 'Nenhum livro usa este subgênero. Não é possível desfazer.'
  return `Está em ${counted(deleteModal.usage, 'livro', 'livros')}, que perdem este subgênero. Não é possível desfazer.`
})

const filteredItems = computed(() => {
  if (!searchQuery.value.trim()) return crud.items.value
  const q = searchQuery.value.toLowerCase()
  return crud.items.value.filter((item) => item.nome.toLowerCase().includes(q))
})

const { visible: pageItems, nextBatch, more, reset } = useLoadMore(filteredItems, { name: `painel-${props.resource}` })

const focusField = async (id: string) => {
  await nextTick()
  document.getElementById(id)?.focus()
}

const closeForm = () => {
  isFormOpen.value = false
  newName.value = ''
}

const onDocumentClick = (e: MouseEvent) => {
  if (!editingId.value) return
  const target = e.target as HTMLElement
  if (target.closest('.entity-row__edit-form')) return
  cancelEdit()
}

const handleCreate = async () => {
  const name = newName.value.trim()
  if (!name) return
  isCreating.value = true
  actionError.value = ''
  retryAction.value = null

  try {
    const created = await crud.create(name)
    newName.value = ''
    toast.show(`"${created.nome}" adicionado.`)
  } catch (e) {
    actionError.value = errorText(e, `Não foi possível adicionar o ${props.singular}. Tente de novo.`)
    useErrorReporter().captureException(e, { context: 'EntityTab.createItem' })
  } finally {
    isCreating.value = false
  }
}

const startEdit = (item: SupportEntity) => {
  actionError.value = ''
  retryAction.value = null
  editingId.value = item._id
  editingName.value = item.nome
  focusField(`edit-${item._id}`)
}

const cancelEdit = () => {
  editingId.value = null
  editingName.value = ''
}

const handleUpdate = async () => {
  const name = editingName.value.trim()
  if (!editingId.value || !name) return
  isUpdating.value = true
  actionError.value = ''
  retryAction.value = null

  try {
    const updated = await crud.update(editingId.value, name)
    toast.show(`Renomeado para "${updated.nome}".`)
    cancelEdit()
  } catch (e) {
    actionError.value = errorText(e, `Não foi possível renomear o ${props.singular}. Tente de novo.`)
    useErrorReporter().captureException(e, { context: 'EntityTab.updateItem' })
  } finally {
    isUpdating.value = false
  }
}

const confirmDelete = async (item: SupportEntity) => {
  if (countingId.value) return
  actionError.value = ''
  retryAction.value = null
  countingId.value = item._id
  try {
    deleteModal.usage = props.resource === 'subgeneros' ? (await getSubgenreUsage(item._id)).books : 0
  } catch (e) {
    actionError.value = errorText(e, 'Não foi possível contar os livros. Tente de novo.')
    retryAction.value = () => confirmDelete(item)
    return
  } finally {
    countingId.value = null
  }
  deleteModal.title = `Remover "${item.nome}"?`
  deleteModal.error = ''
  deleteModal.targetId = item._id
  deleteModal.open = true
}

const handleDelete = async () => {
  const removed = crud.items.value.find((item) => item._id === deleteModal.targetId)
  isDeleting.value = true
  deleteModal.error = ''

  try {
    await crud.remove(deleteModal.targetId)
    deleteModal.open = false
    cancelEdit()
    toast.show(`"${removed?.nome}" removido.`)
  } catch (e) {
    deleteModal.error = errorText(e, `Não foi possível remover o ${props.singular}. Tente de novo.`)
    useErrorReporter().captureException(e, { context: 'EntityTab.deleteItem' })
  } finally {
    isDeleting.value = false
  }
}

watch(searchQuery, () => reset())

watch(isFormOpen, (open) => {
  if (open) focusField(`new-${props.resource}`)
})

watch(editingId, (id) => {
  document.removeEventListener('click', onDocumentClick)
  if (clickOutsideTimer) clearTimeout(clickOutsideTimer)

  if (id) {
    clickOutsideTimer = setTimeout(() => {
      document.addEventListener('click', onDocumentClick)
    }, 0)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  if (clickOutsideTimer) clearTimeout(clickOutsideTimer)
})

onMounted(() => crud.fetchAll())
</script>

<style lang="scss" scoped>
.entity-tab {
  overflow: hidden;

  &__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3) var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border-default);
  }

  &__desc {
    margin: 0;
    font-size: var(--font-size-ui);
    color: var(--color-text-secondary);
  }
}

.entity-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border-default);
  background: var(--color-background-subtle);

  &__field {
    flex: 1 1 var(--field-basis);
  }

  &__actions {
    display: flex;
    gap: var(--space-2);
  }
}

.entity-notice {
  margin: var(--space-4);
}

.entity-tab .entity-search {
  width: auto;
  margin: var(--space-3) var(--space-4);
}

.entity-items {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--color-border-default);
}

.entity-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: var(--row-min);
  padding-block: var(--space-1);

  &__name {
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-default);
  }

  &__actions,
  &__edit-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
  }

  &__edit-form {
    flex: 1;
  }

  &__edit-field {
    flex: 1;
  }

  &__remove {
    display: flex;
    flex: 1 1 100%;
    padding-top: var(--space-2);
    border-top: 1px solid var(--color-border-default);
  }

  @media (max-width: $bp-phone-max) {
    flex-wrap: wrap;
    padding-block: var(--space-2);

    &__name,
    &__edit-field {
      flex: 1 1 100%;
    }

    &__actions {
      margin-left: auto;
    }
  }
}

@media (max-width: $bp-phone-max) {
  .entity-tab__header,
  .entity-form,
  .entity-row {
    padding-inline: var(--space-4);
  }

  .entity-tab .entity-search,
  .entity-notice {
    margin-inline: var(--space-4);
  }
}
</style>
