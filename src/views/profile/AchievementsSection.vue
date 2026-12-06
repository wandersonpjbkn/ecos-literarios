<template>
  <div class="area-section">
    <SectionHeader title="Conquistas" />

    <AppNotice
      v-if="store.failed"
      text="Não foi possível abrir suas conquistas. Tente de novo."
      retry
      @retry="reloadAchievements()"
    />
    <BaseSpinner v-else-if="!isLoaded">
      <p>Carregando as conquistas</p>
    </BaseSpinner>

    <template v-else>
      <div class="ach-stack width-column">
        <div class="ach-summary panel-box">
          <p class="ach-summary__total">
            {{ store.earned.length }} de {{ total }}
            <small>medalhas</small>
          </p>
          <ul class="ach-summary__tiers" aria-label="Por cor">
            <li v-for="difficulty in DIFFICULTY_ORDER" :key="difficulty">
              <AchievementMedal :difficulty="difficulty" earned size="sm" />
              <span>
                <b>{{ byDifficulty[difficulty] }}</b> de {{ DIFFICULTY_LABEL[difficulty].toLowerCase() }}
              </span>
            </li>
          </ul>
        </div>

        <section v-if="fresh.length" class="ach-new panel-box" aria-labelledby="ach-new-title">
          <h3 id="ach-new-title" class="ach-new__title">Novas</h3>
          <ul class="ach-new__list">
            <li v-for="item in fresh" :key="item.achievement">
              <BasePill
                as="a"
                class="ach-new__link"
                :href="`#achievement-${item.achievement}`"
                @click.prevent="goToRow(item.achievement)"
              >
                <AchievementMedal :difficulty="item.difficulty" earned size="sm" />
                {{ item.name }}
              </BasePill>
            </li>
          </ul>
        </section>

        <div v-if="store.hidden" class="ach-hidden panel-box">
          <span class="ach-hidden__row" aria-hidden="true">
            <AchievementMedal
              v-for="index in store.hidden"
              :key="index"
              difficulty="copper"
              :earned="false"
              size="sm"
            />
          </span>
          <span class="ach-hidden__text">
            {{
              store.hidden === 1
                ? 'Uma medalha oculta ainda não encontrada'
                : `${store.hidden} medalhas ocultas ainda não encontradas`
            }}
          </span>
        </div>

        <CheckRow
          class="ach-sound panel-box"
          label="Tocar um som ao ganhar uma conquista"
          detail="Vale neste aparelho"
          :checked="soundOn"
          @change="setSound(!soundOn)"
        />
      </div>

      <section
        v-for="family in families"
        :key="family.name"
        class="ach-family width-column"
        :aria-labelledby="familyId(family.name)"
      >
        <h3 :id="familyId(family.name)" class="ach-family__title">{{ family.name }}</h3>
        <ul class="ach-list panel-box">
          <AchievementRow
            v-for="row in family.rows"
            :key="row.achievement"
            :row="row"
            :is-new="row.medals.some((medal) => arrived.has(medal.key))"
            :highlighted="highlighted === row.achievement"
          />
        </ul>
      </section>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import {
  DIFFICULTY_LABEL,
  DIFFICULTY_ORDER,
  achievementFamilies,
  medalsByDifficulty,
  newAchievements,
} from '@/data/achievements'

import { useAchievementsStore, useAuthStore } from '@/stores'

import { useUtils } from '@/composables'
import { useAchievementSound } from '@/composables/achievementSound'
import { reloadAchievements, seeAchievements } from '@/composables/achievementSync'

import AchievementMedal from '@/components/achievements/AchievementMedal.vue'
import AchievementRow from '@/components/achievements/AchievementRow.vue'
import BasePill from '@/components/ui/BasePill.vue'
import CheckRow from '@/components/ui/CheckRow.vue'
import SectionHeader from '@/components/ui/SectionHeader.vue'

const store = useAchievementsStore()
const auth = useAuthStore()
const { soundOn, setSound } = useAchievementSound()

const HIGHLIGHT_MS = 1600

const arrived = reactive(new Set<string>())
const highlighted = ref<string | null>(null)
let highlightTimer: ReturnType<typeof setTimeout> | undefined

const isLoaded = computed(() => !!auth.user && store.loadedFor === auth.user._id)
const total = computed(() => store.earned.length + store.locked.length + store.hidden)
const byDifficulty = computed(() => medalsByDifficulty(store.earned))
const families = computed(() =>
  achievementFamilies({ earned: store.earned, locked: store.locked, hidden: store.hidden }),
)

const fresh = computed(() => newAchievements(store.earned, [...arrived]))

const goToRow = (achievement: string) => {
  const row = document.getElementById(`achievement-${achievement}`)
  row?.scrollIntoView({ block: 'center' })
  row?.focus({ preventScroll: true })
  highlighted.value = achievement
  clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => (highlighted.value = null), HIGHLIGHT_MS)
}

onBeforeUnmount(() => clearTimeout(highlightTimer))

const ROW_HASH = '#achievement-'
const route = useRoute()

watch(
  () => [isLoaded.value, route.hash] as const,
  async ([loaded, hash]) => {
    if (!loaded || !hash.startsWith(ROW_HASH)) return
    await nextTick()
    goToRow(hash.slice(ROW_HASH.length))
  },
  { immediate: true },
)

const { slugify } = useUtils()
const familyId = (name: string) => `family-${slugify(name)}`

watch(
  () => (isLoaded.value ? store.earned.filter(({ seen }) => !seen).map(({ key }) => key) : []),
  (unseen) => {
    if (unseen.length === 0) return
    unseen.forEach((key) => arrived.add(key))
    seeAchievements(unseen)
  },
  { immediate: true },
)
</script>

<style lang="scss" scoped>
.ach-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.ach-summary {
  display: grid;
  grid-template-columns: 1fr;
  align-items: center;
  gap: var(--space-2) var(--space-6);
  padding: var(--space-4);

  @media (min-width: $bp-tablet-min) {
    grid-template-columns: auto 1fr;
  }

  &__total {
    margin: 0;
    font-size: var(--font-size-title);
    font-weight: var(--font-weight-bold);
    white-space: nowrap;

    small {
      display: block;
      font-size: var(--font-size-caption);
      font-weight: var(--font-weight-regular);
      color: var(--color-text-subtle);
    }
  }

  &__tiers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-5);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-size-meta);
    color: var(--color-text-secondary);

    li {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
    }

    b {
      color: var(--color-text-default);
    }
  }
}

.ach-new {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);

  &__title {
    margin: 0;
    font-size: var(--font-size-ui);
    font-weight: var(--font-weight-bold);
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__link {
    max-width: 100%;
    padding-inline-start: var(--space-2);
    white-space: normal;
    text-align: start;
    color: var(--color-text-default);
  }
}

.ach-hidden {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);

  &__row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  &__text {
    font-size: var(--font-size-meta);
    color: var(--color-text-secondary);
  }
}

.ach-sound {
  min-height: var(--row-min);
  padding-inline: var(--space-4);
}

.ach-family {
  margin-top: var(--space-8);

  &__title {
    margin: 0 0 var(--space-3);
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-bold);
  }
}

.ach-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
