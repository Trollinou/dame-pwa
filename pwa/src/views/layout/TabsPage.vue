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
          <ion-icon :icon="authStore.isAuthenticated ? personCircle : logInOutline" />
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
