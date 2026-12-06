<template>
  <AreaLayout title="Minha conta" nav-label="Seções da conta" :groups="groups">
    <template #foot>
      <SupportLink class="area-link" />
      <button type="button" class="area-link area-link--leave" @click="handleLogout">
        <BaseIcon name="sign-out" aria-hidden="true" />
        Sair da conta
      </button>
      <RouterLink v-if="authStore.isEditor" :to="{ name: 'admin-books' }" class="area-link">Painel do clube</RouterLink>
    </template>
  </AreaLayout>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { unseenAchievements } from '@/data/achievements'

import { useAchievementsStore, useAuthStore } from '@/stores'

import { useAuth } from '@/composables'

import AreaLayout from '@/layouts/AreaLayout.vue'
import type { AreaGroup } from '@/layouts/AreaSections.vue'

import SupportLink from '@/components/ui/SupportLink.vue'

const achievements = useAchievementsStore()

const groups = computed<AreaGroup[]>(() => [
  {
    title: 'Conta',
    links: [
      { name: 'account-you', label: 'Perfil' },
      { name: 'account-achievements', label: 'Conquistas', badge: unseenAchievements(achievements.earned) },
      { name: 'account-formats', label: 'O que você quer ver' },
      { name: 'account-claim', label: 'Vincular meu nome' },
      { name: 'account-device', label: 'Dados salvos' },
    ],
  },
])

const router = useRouter()
const authStore = useAuthStore()
const { logout } = useAuth()

const handleLogout = async () => {
  await logout()
  router.push('/')
}
</script>
