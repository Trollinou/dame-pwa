<template>
  <div>
    <div v-if="tournamentStore.isLoading" class="ion-text-center ion-padding">
      <ion-spinner name="crescent"></ion-spinner>
      <p>Chargement des tournois...</p>
    </div>

    <div v-else-if="tournamentError && filteredTournaments.length === 0" class="ion-text-center ion-padding">
      <ion-icon :icon="cloudOfflineOutline" size="large" color="medium"></ion-icon>
      <p class="ion-margin-top">{{ tournamentError }}</p>
      <ion-button fill="solid" class="ion-margin-top" @click="$emit('retry')">Réessayer</ion-button>
    </div>

    <div v-else>
      <div v-if="tournamentError && filteredTournaments.length > 0" class="dame-banner dame-banner--warning ion-margin-bottom">
        <ion-icon :icon="cloudOfflineOutline"></ion-icon>
        <span>Mode hors-ligne : Affichage des données en cache</span>
      </div>

      <div v-if="filteredTournaments.length > 0">
        <SplitMasterDetail
          :has-selection="!!selectedTournamentId"
          empty-title="Aucun tournoi sélectionné"
          empty-message="Sélectionnez un tournoi dans la liste pour voir les modalités d'inscription et le règlement."
        >
          <!-- 1/3 GAUCHE : Liste des tournois -->
          <template #master>
            <ion-list class="tournaments-list" lines="full">
              <ion-item
                v-for="item in filteredTournaments"
                :key="item.id"
                button
                :detail="false"
                @click="handleTournamentClick(item)"
                :class="['dame-list-item', { 'is-active': isTabletLandscape && item.id === selectedItem?.id }]"
              >
                <ion-icon slot="start" :icon="trophyOutline" color="primary" class="ion-margin-end"></ion-icon>
                <ion-label>
                  <h2 v-safe-html="item.title"></h2>
                  <p>Compétition</p>
                </ion-label>
                <div slot="end" class="dame-badge-group">
                  <ion-badge v-if="unreadStore.isTournamentUnread(item)" color="danger">
                    Nouveau
                  </ion-badge>
                  <ion-icon :icon="chevronForwardOutline" color="medium" class="dame-list-chevron"></ion-icon>
                </div>
              </ion-item>
            </ion-list>
          </template>

          <!-- 2/3 DROITE : Panneau de détails en mode paysage / desktop -->
          <template #detail>
            <AgendaDetailContent
              v-if="selectedItem?.object_type === 'dame_agenda'"
              :event-id="selectedItem.object_id"
            />
            <TournamentDetailContent
              v-else-if="selectedItem"
              :page-id="selectedItem.object_id"
            />
          </template>
        </SplitMasterDetail>
      </div>

      <div v-else-if="!tournamentStore.isLoading" class="ion-text-center ion-padding">
        <p v-if="searchQuery">Aucun tournoi ne correspond à "{{ searchQuery }}".</p>
        <p v-else>Aucun tournoi disponible pour le moment.</p>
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
  IonItem,
  IonLabel,
  IonIcon,
  IonButton,
  IonBadge
} from '@ionic/vue';
import { trophyOutline, chevronForwardOutline, cloudOfflineOutline } from 'ionicons/icons';
import { useTournamentStore, type MenuItem } from '@/stores/tournament';
import { useUnreadStore } from '@/stores/unread';
import { removeAccents } from '@/utils/stringUtils';
import { useIsTabletLandscape } from '@/composables/core/useIsTabletLandscape';
import SplitMasterDetail from '@/components/shared/SplitMasterDetail.vue';
import TournamentDetailContent from '@/components/public/agenda/detail/TournamentDetailContent.vue';
import AgendaDetailContent from '@/components/public/agenda/detail/AgendaDetailContent.vue';

const router = useRouter();
const tournamentStore = useTournamentStore();
const unreadStore = useUnreadStore();
const { isTabletLandscape } = useIsTabletLandscape();

const props = defineProps<{
  searchQuery: string;
  tournamentError: string | null;
}>();

const emit = defineEmits<{
  (e: 'go-to-tournament-detail', id: number): void;
  (e: 'retry'): void;
}>();

const selectedItem = ref<MenuItem | null>(null);
const selectedTournamentId = computed(() => selectedItem.value?.object_id ?? null);

const filteredTournaments = computed(() => {
  const topLevel = tournamentStore.menuItems.filter((item) => String(item.parent) === '0');
  if (!props.searchQuery.trim()) return topLevel;
  const query = removeAccents(props.searchQuery.toLowerCase());
  return topLevel.filter((item) =>
    removeAccents((item.title || '').toLowerCase()).includes(query)
  );
});

const autoSelectFirst = () => {
  if (filteredTournaments.value.length > 0) {
    const existing = filteredTournaments.value.find((t) => t.id === selectedItem.value?.id);
    if (!existing) {
      const first = filteredTournaments.value[0];
      selectedItem.value = first;
      if (isTabletLandscape.value) {
        unreadStore.markTournamentAsSeen(first.object_id, first.modified);
      }
    }
  } else {
    selectedItem.value = null;
  }
};

const handleTournamentClick = (item: MenuItem) => {
  selectedItem.value = item;
  unreadStore.markTournamentAsSeen(item.object_id, item.modified);
  if (!isTabletLandscape.value) {
    if (item.object_type === 'dame_agenda') {
      router.push(`/agenda/${item.object_id}`);
      return;
    }
    emit('go-to-tournament-detail', item.object_id);
  }
};

watch(filteredTournaments, () => {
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
