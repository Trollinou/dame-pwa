<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet></ion-router-outlet>
      <ion-tab-bar v-show="!isContenuPage" slot="bottom">
        <ion-tab-button
          tab="apprentissage"
          href="/apprendre"
          @click.capture="handleLearningTabClick($event)"
        >
          <ion-icon :icon="schoolOutline" />
          <ion-label>Apprentissage</ion-label>
        </ion-tab-button>

        <ion-tab-button
          v-if="showProfileTab"
          tab="profiles"
          href="/profiles"
          @click.capture="handleSwitchProfileClick($event)"
        >
          <ion-icon :icon="peopleOutline" />
          <ion-label>{{ profileTabLabel }}</ion-label>
        </ion-tab-button>

        <ion-tab-button
          tab="sync"
          href="/sync"
          @click.capture="handleSyncTabClick($event)"
        >
          <ion-icon :icon="sessionStore.mode === 'club' ? lockClosedOutline : syncOutline" />
          <ion-label>Synchro</ion-label>
          <ion-badge v-if="sessionStore.totalPendingCount > 0" color="warning" class="tab-badge">
            {{ sessionStore.totalPendingCount }}
          </ion-badge>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>

    <EeaPinModal v-model:is-open="showPinModal" @verified="navigateToSync" />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonBadge,
  useIonRouter,
} from '@ionic/vue';
import {
  schoolOutline,
  peopleOutline,
  lockClosedOutline,
  syncOutline,
} from 'ionicons/icons';
import { useEeaSessionStore } from '@/stores/eeaSession';
import { useApprentissageStore } from '@/stores/apprentissage';
import EeaPinModal from '@/components/eea/EeaPinModal.vue';

const route = useRoute();
const router = useRouter();
const ionRouter = useIonRouter();
const sessionStore = useEeaSessionStore();
const apprentissageStore = useApprentissageStore();
const showPinModal = ref(false);

const isContenuPage = computed(() =>
  route.path.startsWith('/apprendre/contenu/')
);

const showProfileTab = computed(
  () => sessionStore.mode === 'club' || sessionStore.profiles.length > 1
);

const profileTabLabel = computed(() => {
  if (sessionStore.mode === 'club') {
    return sessionStore.activeProfile?.prenom || "Changer d'élève";
  }
  return sessionStore.activeProfile?.prenom || 'Profil';
});

const handleLearningTabClick = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  if (route.path !== '/apprendre') {
    ionRouter.navigate('/apprendre', 'root', 'replace');
  }
};

const handleSwitchProfileClick = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  sessionStore.clearActiveProfile();
  apprentissageStore.clearData();
  void router.replace('/profiles');
};

const handleSyncTabClick = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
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
