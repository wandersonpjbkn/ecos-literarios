<template>
  <AppButton ref="button" size="md" :disabled="disabled" :busy="opening" @click="open">
    <BaseIcon name="pencil" aria-hidden="true" />
    <template v-if="opening">Abrindo</template>
    <slot v-else>Editar</slot><span v-if="title" class="visually-hidden">{{ ' ' }}{{ title }}</span>
  </AppButton>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'

import { useBookForm } from '@/composables/useBookForm'

import AppButton from '@/components/ui/AppButton.vue'
import BaseIcon from '@/components/ui/BaseIcon.vue'

const props = withDefaults(
  defineProps<{
    bookId: string
    title?: string
    field?: 'porque'
    fallback?: () => HTMLElement | null | undefined
    disabled?: boolean
  }>(),
  { title: '', field: undefined, fallback: undefined, disabled: false },
)

const bookForm = useBookForm()

const button = ref<{ $el: HTMLElement } | null>(null)

const opening = computed(() => bookForm.isOpening(props.bookId, props.field))

const returnTo = () => {
  const own = button.value?.$el
  return own?.isConnected ? own : props.fallback?.()
}

const open = () => bookForm.openEdit(props.bookId, { field: props.field, fallback: returnTo })
</script>
