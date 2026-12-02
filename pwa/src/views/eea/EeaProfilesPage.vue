<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>{{ sessionStore.mode === 'club' ? 'Choisis ton profil' : 'Sélection du profil' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="handleOpenSync" title="Espace Entraîneur / Synchronisation">
            <ion-icon slot="icon-only" :icon="sessionStore.mode === 'club' ? lockClosedOutline : syncOutline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper eea-container">
        <div class="eea-profile-toolbar">
          <ion-searchbar
            v-model="searchQuery"
            placeholder="Rechercher un prénom ou nom..."
            :autocorrect="false"
            autocomplete="off"
          ></ion-searchbar>

          <ion-badge v-if="sessionStore.totalPendingCount > 0" color="warning">
            {{ sessionStore.totalPendingCount }} en attente d'envoi
          </ion-badge>
        </div>

        <!-- Filtres par groupe en Mode Club -->
        <div v-if="availableGroups.length > 0" class="eea-group-chips">
          <ion-chip
            :color="selectedGroupSlug === '' ? 'primary' : 'medium'"
            :outline="selectedGroupSlug !== ''"
            @click="selectedGroupSlug = ''"
          >
            <ion-label>Tous ({{ sessionStore.profiles.length }})</ion-label>
          </ion-chip>
          <ion-chip
            v-for="grp in availableGroups"
            :key="grp.slug"
            :color="selectedGroupSlug === grp.slug ? 'primary' : 'medium'"
            :outline="selectedGroupSlug !== grp.slug"
            @click="selectedGroupSlug = grp.slug"
          >
            <ion-label>{{ grp.name }}</ion-label>
          </ion-chip>
        </div>

        <div v-if="filteredProfiles.length === 0" class="ion-text-center ion-padding">
          <p>Aucun profil trouvé.</p>
        </div>

        <div v-else class="eea-profiles-grid">
          <ion-card
            v-for="profile in filteredProfiles"
            :key="profile.memberId"
            button
            class="eea-profile-card"
            @click="chooseProfile(profile.memberId)"
          >
            <ion-card-header>
              <ion-card-title>{{ profile.displayName }}</ion-card-title>
              <ion-card-subtitle v-if="profile.groups.length > 0">
                {{ profile.groups.map((g) => g.name).join(' · ') }}
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <div class="eea-profile-card-meta">
                <ion-badge color="success">
                  {{ profile.elementsValides.length }} validés
                </ion-badge>
                <ion-icon :icon="arrowForwardOutline" color="primary"></ion-icon>
              </div>
            </ion-card-content>
          </ion-card>
        </div>
      </div>

      <EeaPinModal v-model:is-open="showPinModal" @verified="navigateToSync" />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
  IonSearchbar,
  IonBadge,
  IonChip,
  IonLabel,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
} from '@ionic/vue';
import {
  lockClosedOutline,
  syncOutline,
  arrowForwardOutline,
} from 'ionicons/icons';
import { useEeaSessionStore } from '@/stores/eeaSession';
import { useApprentissageStore } from '@/stores/apprentissage';
import EeaPinModal from '@/components/eea/EeaPinModal.vue';

const router = useRouter();
const sessionStore = useEeaSessionStore();
const apprentissageStore = useApprentissageStore();

const searchQuery = ref('');
const selectedGroupSlug = ref('');
const showPinModal = ref(false);

onMounted(async () => {
  if (!sessionStore.isInitialized) {
    await sessionStore.loadFromDb();
  }
});

const availableGroups = computed(() => {
  const map = new Map<string, { id: number; name: string; slug: string }>();
  for (const p of sessionStore.profiles) {
    for (const g of p.groups || []) {
      if (!map.has(g.slug)) {
        map.set(g.slug, g);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
});

const filteredProfiles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return sessionStore.profiles.filter((p) => {
    if (
      selectedGroupSlug.value &&
      !p.groups.some((g) => g.slug === selectedGroupSlug.value)
    ) {
      return false;
    }
    if (!q) return true;
    return (
      p.displayName.toLowerCase().includes(q) ||
      p.prenom.toLowerCase().includes(q) ||
      p.nom.toLowerCase().includes(q)
    );
  });
});

const chooseProfile = async (memberId: number) => {
  sessionStore.selectProfile(memberId);
  await apprentissageStore.fetchParcours(true);
  await apprentissageStore.fetchProgression(true);
  await router.push('/apprendre');
};

const handleOpenSync = () => {
  if (sessionStore.mode === 'club') {
    showPinModal.value = true;
  } else {
    void navigateToSync();
  }
};

const navigateToSync = async () => {
  await router.push('/sync');
};
</script>
