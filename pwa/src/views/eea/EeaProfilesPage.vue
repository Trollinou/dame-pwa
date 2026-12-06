<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>{{ sessionStore.mode === 'club' ? 'Choisis ton profil' : 'Sélection du profil' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper eea-container eea-container--wide">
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
            :class="[
              'eea-profile-card',
              { 'eea-profile-card--active': sessionStore.activeProfile?.memberId === profile.memberId },
            ]"
            @click="chooseProfile(profile.memberId)"
          >
            <div class="eea-profile-card-body">
              <MemberAvatarBadge
                :avatar="profile.avatar"
                :member-id="profile.memberId"
                size="md"
              />
              <div class="eea-profile-card-name">
                <div class="eea-profile-card-firstname">
                  {{ profileDisplayLabels.get(profile.memberId)?.firstName || profile.displayName }}
                </div>
                <div
                  v-if="profileDisplayLabels.get(profile.memberId)?.secondaryLabel"
                  :class="[
                    'eea-profile-card-lastname',
                    { 'eea-profile-card-lastname--full': profileDisplayLabels.get(profile.memberId)?.isFullLastName },
                  ]"
                >
                  {{ profileDisplayLabels.get(profile.memberId)?.secondaryLabel }}
                </div>
              </div>
              <span
                :class="[
                  'eea-profile-progress-pill',
                  { 'eea-profile-progress-pill--active': profile.elementsValides.length > 0 },
                ]"
              >
                {{
                  profile.elementsValides.length > 0
                    ? `${profile.elementsValides.length} validé${profile.elementsValides.length > 1 ? 's' : ''}`
                    : '0 validé'
                }}
              </span>
            </div>
          </ion-card>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSearchbar,
  IonBadge,
  IonChip,
  IonLabel,
  IonCard,
  useIonRouter,
} from '@ionic/vue';
import { useEeaSessionStore } from '@/stores/eeaSession';
import { useApprentissageStore } from '@/stores/apprentissage';
import { includesNormalized } from '@/utils/stringUtils';
import { loadPieceSetStyle } from '@/composables/core/useChessThemeLoader';
import {
  buildProfileDisplayLabels,
  resolveProfileAvatar,
} from '@/utils/eeaProfileUtils';
import MemberAvatarBadge from '@/components/shared/Avatar/MemberAvatarBadge.vue';

const ionRouter = useIonRouter();
const sessionStore = useEeaSessionStore();
const apprentissageStore = useApprentissageStore();

const searchQuery = ref('');
const selectedGroupSlug = ref('');

const profileDisplayLabels = computed(() =>
  buildProfileDisplayLabels(sessionStore.profiles)
);

watch(
  () => sessionStore.profiles,
  (list) => {
    const sets = new Set(
      list.map((p) => resolveProfileAvatar(p.avatar, p.memberId).piece_set)
    );
    for (const set of sets) {
      void loadPieceSetStyle(set);
    }
  },
  { immediate: true }
);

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
  const q = searchQuery.value.trim();
  return sessionStore.profiles
    .filter((p) => {
      if (
        selectedGroupSlug.value &&
        !p.groups.some((g) => g.slug === selectedGroupSlug.value)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        includesNormalized(p.displayName, q) ||
        includesNormalized(p.prenom, q) ||
        includesNormalized(p.nom, q)
      );
    })
    .sort((a, b) => {
      const firstCmp = (a.prenom || a.displayName).localeCompare(
        b.prenom || b.displayName,
        'fr',
        { sensitivity: 'base' }
      );
      if (firstCmp !== 0) return firstCmp;
      return (a.nom || '').localeCompare(b.nom || '', 'fr', {
        sensitivity: 'base',
      });
    });
});

const chooseProfile = async (memberId: number) => {
  const isSameProfile = sessionStore.activeProfile?.memberId === memberId;
  if (!isSameProfile) {
    apprentissageStore.clearData();
    sessionStore.selectProfile(memberId);
    await apprentissageStore.fetchParcours(true);
    await apprentissageStore.fetchProgression(true);
  }
  ionRouter.navigate('/apprendre', 'root', 'replace');
};
</script>
