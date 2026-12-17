<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button></ion-menu-button>
        </ion-buttons>
        <ion-title>
          <div class="dame-brand-header">
            <img src="/assets/icon/logo.png" class="brand-logo" alt="Logo Echiquier Lédonien" />
            <span class="brand-name">Echiquier Lédonien</span>
          </div>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button @click="logout">
            <ion-icon slot="icon-only" :icon="logOutOutline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper">
        <div class="dashboard-section">
          <ion-list-header>
            <ion-label>Prochains Anniversaires</ion-label>
          </ion-list-header>

          <!-- État de chargement (Spinner bloquant uniquement si vide) -->
          <div v-if="isLoading && birthdays.length === 0" class="ion-text-center ion-padding">
            <ion-spinner name="crescent"></ion-spinner>
            <p>Chargement des données...</p>
          </div>

          <!-- Liste des anniversaires -->
          <ion-list v-else-if="birthdays.length > 0" :inset="true">
            <ion-item v-for="birthday in birthdays" :key="birthday.id">
              <ion-icon slot="start" :icon="giftOutline" color="primary"></ion-icon>
              <ion-label>
                <h2>{{ birthday.name }}</h2>
                <p>{{ formatDate(birthday.date) }}</p>
              </ion-label>
              <ion-badge slot="end" color="secondary">
                {{ birthday.next_age }} ans
              </ion-badge>
            </ion-item>
          </ion-list>

          <!-- Liste vide -->
          <div v-else class="ion-text-center ion-padding">
            <p>Aucun anniversaire à venir.</p>
            <ion-button fill="clear" @click="dashboardStore.fetchBirthdays(true)">
              Rafraîchir
            </ion-button>
          </div>
        </div>

        <!-- Préparation des événements majeurs -->
        <div v-if="preparationItems.length > 0" class="dashboard-section ion-margin-top">
          <ion-list-header>
            <ion-label>Préparation des événements</ion-label>
            <ion-badge v-if="totalOverdueTasks > 0" color="danger">
              {{ totalOverdueTasks }} en retard
            </ion-badge>
          </ion-list-header>

          <EventPreparationCard
            v-for="item in preparationItems"
            :key="item.id"
            :summary="item"
            clickable
          />
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonList,
  IonItem,
  IonLabel,
  IonListHeader,
  IonIcon,
  IonBadge,
  IonSpinner,
  IonButtons,
  IonButton,
  IonMenuButton,
  onIonViewWillEnter
} from '@ionic/vue';
import { giftOutline, logOutOutline } from 'ionicons/icons';
import { storeToRefs } from 'pinia';

// Import des stores
import { useDashboardStore } from '@/stores/dashboard';
import { useMemberStore } from '@/stores/members';
import { useAgendaStore } from '@/stores/agenda';
import { useContactStore } from '@/stores/contacts';
import { useMessageStore } from '@/stores/messages';
import { useBenevolatStore } from '@/stores/benevolat';
import { useAuthStore } from '@/stores/auth';
import EventPreparationCard from '@/components/admin/EventPreparationCard.vue';

// Initialisation des stores
const dashboardStore = useDashboardStore();
const memberStore = useMemberStore();
const agendaStore = useAgendaStore();
const contactStore = useContactStore();
const messageStore = useMessageStore();
const benevolatStore = useBenevolatStore();
const authStore = useAuthStore();

const { birthdays, isLoading, preparationItems, totalOverdueTasks } = storeToRefs(dashboardStore);

/**
 * Formatage simple de la date (YYYY-MM-DD -> DD/MM/YYYY)
 */
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

/**
 * Déconnexion
 */
const logout = () => {
  authStore.logout();
};

/**
 * Pré-chargement silencieux de TOUTES les données de l'application
 */
const preloadAllData = () => {
  dashboardStore.fetchBirthdays();
  dashboardStore.fetchEventPreparation();
  memberStore.fetchMembers();
  memberStore.fetchSeasons();
  agendaStore.fetchAgenda();
  contactStore.fetchContacts();
  contactStore.fetchContactTypes();
  messageStore.fetchMessages();
  benevolatStore.fetchBenevolatsData();
};

// Rafraîchir les données du dashboard à chaque entrée (gestion silencieuse par le store)
onIonViewWillEnter(() => {
  preloadAllData();
});
</script>
