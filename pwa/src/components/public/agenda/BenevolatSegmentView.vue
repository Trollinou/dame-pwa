<template>
  <div>
    <div v-if="benevolatStore.isLoading" class="ion-text-center ion-padding">
      <ion-spinner name="crescent"></ion-spinner>
      <p>Chargement des appels à bénévoles...</p>
    </div>

    <div v-else>
      <div v-if="openBenevolats.length > 0 || finishedBenevolats.length > 0">
        <SplitMasterDetail
          :has-selection="!!selectedBenevolat"
          empty-title="Aucun appel sélectionné"
          empty-message="Sélectionnez un appel à bénévoles dans la liste pour consulter les créneaux ou vous inscrire."
        >
          <!-- 1/3 GAUCHE : Listes des appels -->
          <template #master>
            <!-- SECTION : APPELS EN COURS -->
            <ion-list v-if="openBenevolats.length > 0" lines="full">
              <ion-list-header>
                <ion-label color="primary">Appels en cours</ion-label>
              </ion-list-header>

              <ion-item
                v-for="benevolat in openBenevolats"
                :key="benevolat.id"
                button
                @click="handleBenevolatClick(benevolat)"
                :class="['dame-list-item', { 'is-active': isTabletLandscape && benevolat.id === selectedBenevolatId }]"
              >
                <ion-icon slot="start" :icon="handRightOutline" color="primary" class="ion-margin-end"></ion-icon>
                <ion-label>
                  <h2 v-safe-html="benevolat.title.rendered" class="ion-text-wrap"></h2>
                  <p>{{ formatBenevolatDates(benevolat) }}</p>
                  <div v-if="hasBadges(benevolat, true)" class="dame-badge-group dame-badge-group--wrap">
                    <ion-badge
                      v-if="benevolat.linked_agenda"
                      color="tertiary"
                      class="badge-linked-agenda"
                      @click.stop="openLinkedAgenda(benevolat.linked_agenda.id)"
                    >
                      📅 Événement associé
                    </ion-badge>
                    <ion-badge
                      v-if="unreadStore.isBenevolatUnread(benevolat)"
                      color="danger"
                    >
                      Nouveau
                    </ion-badge>
                    <ion-badge
                      v-if="benevolatStore.hasUserVoted(benevolat.id) && !authStore.adminMode"
                      color="success"
                    >
                      Inscrit
                    </ion-badge>
                    <ion-badge
                      v-if="authStore.adminMode"
                      color="primary"
                    >
                      {{ benevolatStore.getResponseCount(benevolat.id) }} rép.
                    </ion-badge>
                  </div>
                </ion-label>
              </ion-item>
            </ion-list>

            <!-- SECTION : APPELS TERMINÉS -->
            <ion-list v-if="finishedBenevolats.length > 0" lines="full" class="ion-margin-top">
              <ion-list-header>
                <ion-label color="medium">Appels terminés</ion-label>
              </ion-list-header>

              <ion-item
                v-for="benevolat in finishedBenevolats"
                :key="benevolat.id"
                button
                @click="handleBenevolatClick(benevolat)"
                :class="['dame-list-item', 'finished-item', { 'is-active': isTabletLandscape && benevolat.id === selectedBenevolatId }]"
              >
                <ion-icon slot="start" :icon="handRightOutline" color="medium" class="ion-margin-end icon--dimmed"></ion-icon>
                <ion-label>
                  <h2 v-safe-html="benevolat.title.rendered" class="ion-text-wrap"></h2>
                  <p>{{ formatBenevolatDates(benevolat) }}</p>
                  <div v-if="hasBadges(benevolat, false)" class="dame-badge-group dame-badge-group--wrap">
                    <ion-badge
                      v-if="benevolat.linked_agenda"
                      color="tertiary"
                      class="badge-linked-agenda badge--dimmed"
                      @click.stop="openLinkedAgenda(benevolat.linked_agenda.id)"
                    >
                      📅 Événement associé
                    </ion-badge>
                    <ion-badge
                      v-if="benevolatStore.hasUserVoted(benevolat.id) && !authStore.adminMode"
                      color="success"
                      class="badge--dimmed"
                    >
                      Inscrit
                    </ion-badge>
                    <ion-badge
                      v-if="authStore.adminMode"
                      color="medium"
                    >
                      {{ benevolatStore.getResponseCount(benevolat.id) }} rép.
                    </ion-badge>
                  </div>
                </ion-label>
              </ion-item>
            </ion-list>
          </template>

          <!-- 2/3 DROITE : Panneau d'inscription / détails -->
          <template #detail>
            <BenevolatDetailContent
              v-if="selectedBenevolat"
              :benevolat="selectedBenevolat"
              :benevolat-id="selectedBenevolat.id"
            />
          </template>
        </SplitMasterDetail>
      </div>

      <div v-else-if="!benevolatStore.isLoading" class="ion-text-center ion-padding">
        <p v-if="searchQuery">Aucun appel ne correspond à "{{ searchQuery }}".</p>
        <p v-else>Aucun appel à bénévoles disponible.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonSpinner,
  IonList,
  IonListHeader,
  IonItem,
  IonLabel,
  IonBadge,
  IonIcon
} from '@ionic/vue';
import { handRightOutline } from 'ionicons/icons';
import { useBenevolatStore, type Benevolat } from '@/stores/benevolat';
import { useAuthStore } from '@/stores/auth';
import { useUnreadStore } from '@/stores/unread';
import { removeAccents } from '@/utils/stringUtils';
import { useIsTabletLandscape } from '@/composables/core/useIsTabletLandscape';
import SplitMasterDetail from '@/components/shared/SplitMasterDetail.vue';
import BenevolatDetailContent from '@/components/public/agenda/detail/BenevolatDetailContent.vue';

const router = useRouter();
const benevolatStore = useBenevolatStore();
const authStore = useAuthStore();
const unreadStore = useUnreadStore();
const { isTabletLandscape } = useIsTabletLandscape();

const openLinkedAgenda = (agendaId: number) => {
  if (authStore.adminMode) {
    router.push(`/admin/agenda/${agendaId}`);
  } else {
    router.push(`/agenda/${agendaId}`);
  }
};

const hasBadges = (benevolat: Benevolat, includeUnread: boolean): boolean => {
  return Boolean(
    benevolat.linked_agenda ||
    (includeUnread && unreadStore.isBenevolatUnread(benevolat)) ||
    (benevolatStore.hasUserVoted(benevolat.id) && !authStore.adminMode) ||
    authStore.adminMode
  );
};

const props = defineProps<{
  searchQuery: string;
  todayStr: string;
  initialSelectedId?: number | null;
}>();

const emit = defineEmits<{
  (e: 'view-benevolat', benevolat: Benevolat): void;
}>();

const selectedBenevolatId = ref<number | null>(null);
const pendingInitialId = ref<number | null>(props.initialSelectedId ?? null);

const filteredBenevolats = computed(() => {
  if (!props.searchQuery.trim()) return benevolatStore.benevolats;
  const query = removeAccents(props.searchQuery.toLowerCase());
  return benevolatStore.benevolats.filter((benevolat: Benevolat) =>
    removeAccents((benevolat.title?.rendered || '').toLowerCase()).includes(query)
  );
});

const isBenevolatPast = (benevolat: Benevolat): boolean => {
  if (!benevolat.dame_benevolat_data || !Array.isArray(benevolat.dame_benevolat_data) || benevolat.dame_benevolat_data.length === 0) {
    return false;
  }
  return benevolat.dame_benevolat_data.every((day) => day.date < props.todayStr);
};

const openBenevolats = computed(() => {
  return filteredBenevolats.value.filter((b) => !isBenevolatPast(b));
});

const finishedBenevolats = computed(() => {
  return filteredBenevolats.value.filter((b) => isBenevolatPast(b));
});

const selectedBenevolat = computed(() => {
  if (!selectedBenevolatId.value) return null;
  return filteredBenevolats.value.find((b) => b.id === selectedBenevolatId.value) || null;
});

const applyPendingSelection = (): boolean => {
  if (!pendingInitialId.value) return false;
  const all = [...openBenevolats.value, ...finishedBenevolats.value];
  const target = all.find((b) => b.id === pendingInitialId.value);
  if (!target) return false;
  selectedBenevolatId.value = target.id;
  if (isTabletLandscape.value) {
    unreadStore.markBenevolatAsSeen(target.id, target.modified);
  }
  pendingInitialId.value = null;
  return true;
};

const autoSelectFirst = () => {
  if (applyPendingSelection()) return;

  const all = [...openBenevolats.value, ...finishedBenevolats.value];
  if (all.length > 0) {
    const exists = all.some((b) => b.id === selectedBenevolatId.value);
    if (!exists) {
      // Priorité au premier appel en cours, sinon au premier terminé
      const first = openBenevolats.value[0] || finishedBenevolats.value[0];
      selectedBenevolatId.value = first?.id || null;
      if (isTabletLandscape.value && first) {
        unreadStore.markBenevolatAsSeen(first.id, first.modified);
      }
    }
  } else {
    selectedBenevolatId.value = null;
  }
};

const handleBenevolatClick = (benevolat: Benevolat) => {
  selectedBenevolatId.value = benevolat.id;
  unreadStore.markBenevolatAsSeen(benevolat.id, benevolat.modified);
  if (!isTabletLandscape.value) {
    emit('view-benevolat', benevolat);
  }
};

const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short'
  }).format(date);
};

const formatBenevolatDates = (benevolat: Benevolat): string => {
  const data = benevolat.dame_benevolat_data;
  if (!data || !Array.isArray(data) || data.length === 0) return 'Dates non définies';

  if (data.length === 1) {
    return formatDate(data[0].date);
  }

  const sortedDates = [...data].sort((a, b) => a.date.localeCompare(b.date));
  const firstDate = formatDate(sortedDates[0].date);
  const lastDate = formatDate(sortedDates[sortedDates.length - 1].date);

  return `${firstDate} - ${lastDate} (${data.length} jours)`;
};

watch(
  () => props.initialSelectedId,
  (newId) => {
    pendingInitialId.value = newId ?? null;
    if (newId) {
      applyPendingSelection();
    }
  },
  { immediate: true }
);

watch(filteredBenevolats, () => {
  if (isTabletLandscape.value) {
    autoSelectFirst();
  }
});

watch(isTabletLandscape, (landscape) => {
  if (landscape) {
    autoSelectFirst();
  }
});

onMounted(() => {
  autoSelectFirst();
});
</script>
