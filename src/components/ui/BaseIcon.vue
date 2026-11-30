<template>
  <component :is="dynamicIcon" v-if="dynamicIcon" class="base-icon" v-bind="$attrs" />
</template>

<script lang="ts" setup>
import { computed, defineAsyncComponent } from 'vue'

const props = defineProps<{
  name:
    // UI
    | 'arrow-left'
    | 'arrow-right'
    | 'book'
    | 'checkbox'
    | 'check'
    | 'chevron'
    | 'info'
    | 'error'
    | 'external'
    | 'filter'
    | 'funil'
    | 'heart'
    | 'heart-outline'
    | 'home'
    | 'link'
    | 'menu'
    | 'panel'
    | 'pencil'
    | 'plus'
    | 'reload'
    | 'search'
    | 'sign-out'
    | 'star'
    | 'star-outline'
    | 'times'
    | 'trash'
    | 'user'
    | 'wings'
    // brands
    | 'amazon'
    | 'chrome'
    | 'whatsapp'
    | 'youtube'
}>()

const dynamicIcon = computed(() => {
  if (!props.name) return null
  return defineAsyncComponent(() => import(`@/assets/icons/${props.name}.svg`))
})
</script>
