<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet></ion-router-outlet>
      <ion-tab-bar slot="bottom" v-show="!isContenuPage">
        <ion-tab-button tab="home" href="/tabs/home" @click.capture="handleTabClick($event, '/tabs/home')">
          <ion-icon :icon="homeOutline" />
          <ion-label>Accueil</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="agenda" href="/tabs/agenda" @click.capture="handleTabClick($event, '/tabs/agenda')">
          <ion-icon :icon="calendarOutline" />
          <ion-label>Le Club</ion-label>
          <ion-badge v-if="unreadStore.clubUnreadCount > 0" color="danger" class="tab-badge">
            {{ unreadStore.clubUnreadCount }}
          </ion-badge>
        </ion-tab-button>

        <ion-tab-button tab="apprentissage" href="/tabs/apprentissage" @click.capture="handleTabClick($event, '/tabs/apprentissage')">
          <ion-icon :icon="schoolOutline" />
          <ion-label>Apprentissage</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="profil" href="/tabs/profil" :class="{ 'tab-authenticated': authStore.isAuthenticated }" @click.capture="handleTabClick($event, '/tabs/profil')">
          <MemberAvatarBadge
            v-if="activeMemberId > 0"
            :avatar="memberAvatarStore.getAvatar(activeMemberId)"
            :member-id="activeMemberId"
            size="xs"
            class="tab-avatar-badge"
          />
          <ion-icon v-else :icon="authStore.isAuthenticated ? personCircle : logInOutline" />
          <ion-label>{{ authStore.isAuthenticated ? (authStore.selectedIdentity?.firstname || 'Profil') : 'Connexion' }}</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useUnreadStore } from '@/stores/unread';
import { useMemberAvatarStore } from '@/stores/memberAvatar';
import MemberAvatarBadge from '@/components/shared/Avatar/MemberAvatarBadge.vue';
import {
  IonPage,
  IonTabs,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonBadge,
  onIonViewWillEnter,
  useIonRouter
} from '@ionic/vue';
import {
  homeOutline,
  calendarOutline,
  schoolOutline,
  personCircle,
  logInOutline
} from 'ionicons/icons';

const route = useRoute();
const ionRouter = useIonRouter();
const authStore = useAuthStore();
const unreadStore = useUnreadStore();
const memberAvatarStore = useMemberAvatarStore();

const activeMemberId = computed(() =>
  authStore.isAuthenticated &&
  authStore.isRoiActive &&
  authStore.selectedIdentity?.type === 'member' &&
  (authStore.selectedIdentity.member_id ?? 0) > 0
    ? authStore.selectedIdentity.member_id
    : 0
);

watch(
  () => [authStore.isAuthenticated, authStore.isRoiActive],
  ([authenticated, roiActive]) => {
    if (authenticated && roiActive) {
      void memberAvatarStore.fetchAvatars();
    }
  },
  { immediate: true }
);

const isContenuPage = computed(() => route.path.startsWith('/tabs/apprentissage/contenu/'));

const handleTabClick = (event: Event, targetPath: string) => {
  event.preventDefault();
  event.stopPropagation();
  if (route.path !== targetPath) {
    ionRouter.navigate(targetPath, 'root', 'replace');
  }
};

const syncState = () => {
  if (route.path.startsWith('/tabs')) {
    authStore.adminMode = false;
  }
};

onIonViewWillEnter(() => {
  syncState();
});

watch(
  () => route.path,
  () => {
    syncState();
  },
  { immediate: true }
);
</script>
