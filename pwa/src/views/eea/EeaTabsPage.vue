<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet></ion-router-outlet>
      <ion-tab-bar v-show="!isContenuPage" slot="bottom">
        <ion-tab-button
          tab="apprendre"
          href="/apprendre"
          :disabled="!sessionStore.activeProfile"
          @click.capture="handleLearningTabClick($event)"
        >
          <ion-icon :icon="schoolOutline" />
          <ion-label>Apprentissage</ion-label>
        </ion-tab-button>

        <ion-tab-button
          v-if="showProfileTab"
          tab="profiles"
          href="/profiles"
          @click.capture="handleProfileTabClick($event)"
        >
          <MemberAvatarBadge
            v-if="sessionStore.activeProfile"
            :avatar="sessionStore.activeProfile.avatar"
            :member-id="sessionStore.activeProfile.memberId"
            size="xs"
            class="tab-avatar-badge"
          />
          <ion-icon v-else :icon="peopleOutline" />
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
import { useRoute } from 'vue-router';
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
import EeaPinModal from '@/components/eea/EeaPinModal.vue';
import MemberAvatarBadge from '@/components/shared/Avatar/MemberAvatarBadge.vue';

const route = useRoute();
const ionRouter = useIonRouter();
const sessionStore = useEeaSessionStore();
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
  if (!sessionStore.activeProfile) return;
  if (route.path !== '/apprendre') {
    ionRouter.navigate('/apprendre', 'root', 'replace');
  }
};

const handleProfileTabClick = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  if (route.path !== '/profiles') {
    ionRouter.navigate('/profiles', 'root', 'replace');
  }
};

const handleSyncTabClick = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  if (route.path === '/sync') return;
  if (sessionStore.mode === 'club') {
    showPinModal.value = true;
  } else {
    navigateToSync();
  }
};

const navigateToSync = () => {
  ionRouter.navigate('/sync', 'root', 'replace');
};
</script>
