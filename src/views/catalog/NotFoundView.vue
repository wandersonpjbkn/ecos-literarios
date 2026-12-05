<template>
  <EmptyState
    title-tag="h1"
    title="Não achamos essa página"
    text="O link pode ter chegado incompleto, ou a página mudou de endereço."
  >
    <AppButton :to="lastCatalog" variant="primary">Voltar ao catálogo</AppButton>
  </EmptyState>
</template>

<script lang="ts" setup>
import { useLastCatalog, usePageMeta } from '@/composables'
import { unlockScreenAchievement } from '@/composables/achievementSync'

const lastCatalog = useLastCatalog()

usePageMeta({ title: 'Página não encontrada', description: 'Este endereço não existe no Ecos Literários.' })

void unlockScreenAchievement('lost_page')
</script>
