<template>
  <AppBadge tone="new">
    {{ count }} <span class="visually-hidden">{{ count === 1 ? 'nova' : 'novas' }}</span>
  </AppBadge>
</template>

<script lang="ts" setup>
import AppBadge from '@/components/ui/AppBadge.vue'

defineProps<{
  count: number
}>()
</script>
