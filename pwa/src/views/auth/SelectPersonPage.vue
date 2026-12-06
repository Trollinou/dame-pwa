<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start" v-if="authStore.selectedIdentity">
          <ion-back-button default-href="/tabs/home"></ion-back-button>
        </ion-buttons>
        <ion-title>Qui êtes-vous ?</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper">
        <div class="selection-container">
          <div class="selection-header">
            <ion-icon :icon="peopleOutline" color="primary" class="header-large-icon"></ion-icon>
            <h2>Plusieurs profils trouvés</h2>
            <p>Cet email est lié à plusieurs membres. Veuillez sélectionner la personne qui souhaite agir ou voter.</p>
          </div>

          <div v-if="isLoading" class="ion-text-center ion-padding">
            <ion-spinner name="crescent"></ion-spinner>
            <p>Récupération des profils...</p>
          </div>

          <ion-list v-else lines="none">
            <ion-item 
              v-for="identity in identities" 
              :key="identity.id" 
              button 
              @click="handleSelect(identity)"
              class="identity-card"
            >
              <MemberAvatarBadge
                v-if="authStore.isRoiActive && identity.type === 'member' && (identity.member_id ?? 0) > 0"
                slot="start"
                :avatar="memberAvatarStore.getAvatar(identity.member_id)"
                :member-id="identity.member_id"
                size="sm"
                class="identity-avatar-slot"
              />
              <ion-icon v-else slot="start" :icon="personOutline" color="primary"></ion-icon>
              <ion-label>
                <h2>{{ identity.name }}</h2>
                <p>{{ identity.type === 'representative' ? 'Responsable Légal' : 'Adhérent' }}</p>
              </ion-label>
              <ion-icon slot="end" :icon="chevronForwardOutline" color="medium"></ion-icon>
            </ion-item>
          </ion-list>

          <div class="ion-margin-top ion-text-center">
            <ion-button fill="clear" color="medium" @click="authStore.logout()">
              Annuler et se déconnecter
            </ion-button>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonIcon,
  IonSpinner,
  IonButton,
  IonButtons,
  IonBackButton,
  onIonViewWillEnter,
  onIonViewWillLeave
} from '@ionic/vue';
import { 
  peopleOutline, 
  personOutline, 
  chevronForwardOutline 
} from 'ionicons/icons';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore, type Identity } from '@/stores/auth';
import { useMemberAvatarStore } from '@/stores/memberAvatar';
import MemberAvatarBadge from '@/components/shared/Avatar/MemberAvatarBadge.vue';

const router = useRouter();
const authStore = useAuthStore();
const memberAvatarStore = useMemberAvatarStore();

const identities = computed( () => authStore.myIdentities );
const isLoading = computed( () => authStore.isIdentitiesLoading );

const fetchIdentities = async () => {
  try {
    if (authStore.isRoiActive) {
      void memberAvatarStore.fetchAvatars();
    }
    const list = await authStore.fetchMyIdentities();
    if (list.length === 1) {
      handleSelect(list[0]);
    }
  } catch (error) {
    console.error("Erreur chargement identités:", error);
    router.push('/tabs/home');
  }
};

const handleSelect = (identity: Identity) => {
  authStore.selectIdentity(identity);
  router.push('/tabs/profil');
};

onIonViewWillEnter(() => {
  if (!authStore.isAuthenticated) {
    router.push('/login');
    return;
  }
  fetchIdentities();
});

onIonViewWillLeave(() => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
});
</script>
