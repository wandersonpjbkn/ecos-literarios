<template>
  <AreaLayout ref="area" title="Painel do clube" nav-label="Seções do painel" :groups="visibleGroups">
    <template v-if="permissions.failed" #notice>
      <AppNotice
        text="Não foi possível carregar o que você pode fazer no painel. Tente de novo."
        retry
        :return-focus="panelMain"
        @retry="retryAccountSync"
      />
    </template>
    <template #foot>
      <SupportLink class="area-link" />
      <RouterLink :to="{ name: 'profile-account' }" class="area-link">Minha conta</RouterLink>
    </template>
  </AreaLayout>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore, usePermissionsStore } from '@/stores'

import { retryAccountSync } from '@/composables/accountSync'

import AreaLayout from '@/layouts/AreaLayout.vue'
import type { AreaGroup } from '@/layouts/AreaSections.vue'

import SupportLink from '@/components/ui/SupportLink.vue'

const GROUPS: AreaGroup[] = [
  {
    title: 'Acervo',
    links: [
      { name: 'admin-books', label: 'Livros' },
      { name: 'admin-entities', label: 'Autores e gêneros' },
    ],
  },
  {
    title: 'Pessoas',
    links: [
      { name: 'admin-members', label: 'Membros' },
      { name: 'admin-permissions', label: 'Permissões' },
      { name: 'admin-claims', label: 'Histórico de vínculos' },
    ],
  },
]

const router = useRouter()

const area = ref<{ $el: HTMLElement } | null>(null)
const panelMain = () => area.value?.$el.querySelector<HTMLElement>('main')

const authStore = useAuthStore()
const permissions = usePermissionsStore()

const visibleGroups = computed(() =>
  GROUPS.map((group) => ({ ...group, links: group.links.filter((link) => isOpenToMe(link.name)) })).filter(
    (group) => group.links.length > 0,
  ),
)

const isOpenToMe = (name: string) => !router.resolve({ name }).meta.adminOnly || authStore.isAdmin
</script>
