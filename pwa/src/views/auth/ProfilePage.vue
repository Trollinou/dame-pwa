<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Mon Profil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper">
        <div class="profile-page-shell" :class="{ 'profile-page-shell--auth': authStore.isAuthenticated }">

          <!-- ÉTAT CONNECTÉ -->
          <template v-if="authStore.isAuthenticated">
            <div class="profile-main-col">
              <!-- En-tête du profil -->
              <div class="profile-header">
                <div class="avatar-container">
                  <button
                    v-if="canCustomizeAvatar"
                    type="button"
                    class="profile-avatar-btn"
                    title="Personnaliser votre avatar"
                    aria-label="Personnaliser votre avatar"
                    @click="showAvatarModal = true"
                  >
                    <MemberAvatarBadge
                      :avatar="memberAvatarStore.getAvatar(activeMemberId)"
                      :member-id="activeMemberId"
                      size="md"
                    />
                    <span class="profile-avatar-edit-badge" aria-hidden="true">
                      <ion-icon :icon="pencilOutline"></ion-icon>
                    </span>
                  </button>
                  <ion-icon v-else :icon="personCircleOutline" class="avatar-icon"></ion-icon>
                </div>
                <div class="profile-header-info">
                  <h2>{{ authStore.selectedIdentity?.name || authStore.user?.name }}</h2>
                  <p class="email">{{ authStore.user?.email }}</p>
                  <span class="dame-badge" :class="identityBadgeClass">
                    {{ identityTypeText }}
                  </span>
                </div>
              </div>

              <!-- Section administration (si admin) -->
              <div v-if="authStore.isAdmin" class="dame-panel">
                <div class="admin-access-content">
                  <ion-icon :icon="shieldCheckmarkOutline" color="primary" class="admin-icon"></ion-icon>
                  <div>
                    <h3>Espace Administration</h3>
                    <p>Vous disposez des accès de gestion du club.</p>
                  </div>
                </div>
                <ion-button 
                  expand="block" 
                  color="primary" 
                  fill="solid" 
                  class="dame-btn-large ion-margin-top"
                  @click="goToAdmin"
                >
                  <ion-icon slot="start" :icon="settingsOutline"></ion-icon>
                  Accéder à l'espace Administration
                </ion-button>
              </div>

              <!-- Informations & ELO (si adhérent) -->
              <div v-if="authStore.selectedIdentity?.type === 'member'" class="dame-panel">
                <h3 class="card-title">
                  <ion-icon :icon="trophyOutline" color="primary"></ion-icon>
                  Classements ELO
                </h3>
                <div class="dame-stat-grid dame-stat-grid--3col">
                  <div class="dame-stat-box">
                    <span class="dame-stat-label">Standard</span>
                    <span class="dame-stat-value">{{ authStore.selectedIdentity?.elo_standard || 'N/A' }}</span>
                  </div>
                  <div class="dame-stat-box">
                    <span class="dame-stat-label">Rapide</span>
                    <span class="dame-stat-value">{{ authStore.selectedIdentity?.elo_rapide || 'N/A' }}</span>
                  </div>
                  <div class="dame-stat-box">
                    <span class="dame-stat-label">Blitz</span>
                    <span class="dame-stat-value">{{ authStore.selectedIdentity?.elo_blitz || 'N/A' }}</span>
                  </div>
                </div>
              </div>

              <!-- Membres Associés / Famille -->
              <div v-if="hasAssociatedMembers" class="dame-panel">
                <h3 class="card-title">
                  <ion-icon :icon="peopleOutline" color="primary"></ion-icon>
                  Membres associés
                </h3>
                <ion-list lines="none">
                  <ion-item 
                    v-for="member in authStore.selectedIdentity?.associated_members" 
                    :key="member.member_id"
                    class="dame-list-item"
                  >
                    <MemberAvatarBadge
                      v-if="authStore.isRoiActive && member.member_id > 0"
                      slot="start"
                      :avatar="memberAvatarStore.getAvatar(member.member_id)"
                      :member-id="member.member_id"
                      size="sm"
                      class="member-avatar-slot"
                    />
                    <ion-icon v-else slot="start" :icon="personOutline" class="member-icon"></ion-icon>
                    <ion-label>
                      <h4>{{ member.firstname }} {{ member.name || '' }}</h4>
                      <p>Adhérent</p>
                    </ion-label>
                  </ion-item>
                </ion-list>
              </div>

              <!-- Actions de profil -->
              <div class="actions-container">
                <ion-button 
                  v-if="hasMultipleIdentities" 
                  expand="block" 
                  fill="outline" 
                  class="dame-btn-large"
                  @click="changeIdentity"
                >
                  <ion-icon slot="start" :icon="swapHorizontalOutline"></ion-icon>
                  Changer de profil actif
                </ion-button>

                <!-- Déconnexion tout en bas -->
                <ion-button 
                  expand="block" 
                  color="danger" 
                  fill="outline"
                  class="dame-btn-large"
                  @click="handleLogout"
                >
                  <ion-icon slot="start" :icon="logOutOutline"></ion-icon>
                  Se déconnecter
                </ion-button>
              </div>
            </div>

            <!-- Personnalisation des pièces et du fond de l'échiquier -->
            <div class="profile-side-col">
              <ChessThemeCustomizer />
            </div>
          </template>

          <!-- ÉTAT NON CONNECTÉ -->
          <div v-else class="login-prompt">
            <div class="prompt-header">
              <ion-icon :icon="lockOpenOutline" class="prompt-icon"></ion-icon>
              <h2>Bienvenue sur l'application</h2>
              <p>Connectez-vous ou créez un compte pour accéder à votre espace adhérent, vos cours d'apprentissage, et gérer vos informations.</p>
            </div>
            
            <div class="prompt-actions">
              <ion-button expand="block" color="primary" @click="goToLogin" class="ion-margin-bottom">
                <ion-icon slot="start" :icon="logInOutline"></ion-icon>
                Se connecter
              </ion-button>
              <ion-button expand="block" fill="outline" color="primary" @click="goToRegister">
                <ion-icon slot="start" :icon="personAddOutline"></ion-icon>
                Créer un compte
              </ion-button>
            </div>
          </div>

          <!-- Section Système & Mises à jour PWA -->
          <div class="dame-panel system-panel">
            <div class="system-info">
              <ion-icon :icon="informationCircleOutline" class="system-icon"></ion-icon>
              <div>
                <p class="system-title">Échiquier Lédonien PWA</p>
                <p class="system-version">Version {{ appVersion }}</p>
              </div>
            </div>
            <div class="system-actions">
              <ion-button 
                expand="block"
                fill="outline" 
                size="small"
                :disabled="isChecking"
                @click="handleCheckUpdate"
              >
                <ion-icon slot="start" :icon="cloudDownloadOutline"></ion-icon>
                {{ isChecking ? 'Vérification en cours...' : 'Rechercher les mises à jour' }}
              </ion-button>
              <ion-button 
                expand="block"
                fill="clear" 
                size="small"
                color="medium"
                @click="handleClearCache"
              >
                <ion-icon slot="start" :icon="refreshOutline"></ion-icon>
                Vider le cache & actualiser
              </ion-button>
            </div>
          </div>

        </div>
      </div>

      <MemberAvatarModal
        v-if="canCustomizeAvatar"
        v-model:is-open="showAvatarModal"
        :member-id="activeMemberId"
        :display-name="authStore.selectedIdentity?.firstname || authStore.selectedIdentity?.name || ''"
        :initial-avatar="memberAvatarStore.getAvatar(activeMemberId)"
        :saving="memberAvatarStore.isSaving"
        :informal="false"
        @save="handleSaveAvatar"
      />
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
  IonButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  useIonRouter,
  onIonViewWillEnter,
  onIonViewWillLeave
} from '@ionic/vue';
import {
  personCircleOutline,
  trophyOutline,
  peopleOutline,
  personOutline,
  logOutOutline,
  swapHorizontalOutline,
  shieldCheckmarkOutline,
  settingsOutline,
  lockOpenOutline,
  logInOutline,
  personAddOutline,
  informationCircleOutline,
  cloudDownloadOutline,
  refreshOutline,
  pencilOutline
} from 'ionicons/icons';
import { computed, ref, defineAsyncComponent } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useMemberAvatarStore } from '@/stores/memberAvatar';
import { usePwaUpdate } from '@/composables/core/usePwaUpdate';
import { useFeedback } from '@/composables/core/useFeedback';
import MemberAvatarBadge from '@/components/shared/Avatar/MemberAvatarBadge.vue';
import type { MemberAvatarConfig } from '@/utils/eeaProfileUtils';

const ChessThemeCustomizer = defineAsyncComponent(() => import('@/components/auth/profile/ChessThemeCustomizer.vue'));
const MemberAvatarModal = defineAsyncComponent(() => import('@/components/shared/Avatar/MemberAvatarModal.vue'));

const router = useRouter();
const ionRouter = useIonRouter();
const authStore = useAuthStore();
const memberAvatarStore = useMemberAvatarStore();
const { appVersion, isChecking, checkForUpdates, clearCacheAndReload } = usePwaUpdate();
const { showInfo, showSuccess, showError } = useFeedback();
const identitiesCount = ref(0);
const showAvatarModal = ref(false);

const activeMemberId = computed(() =>
  authStore.selectedIdentity?.type === 'member' &&
  (authStore.selectedIdentity.member_id ?? 0) > 0
    ? authStore.selectedIdentity.member_id
    : 0
);

const canCustomizeAvatar = computed(
  () => authStore.isRoiActive && activeMemberId.value > 0
);

const handleCheckUpdate = async () => {
  const result = await checkForUpdates();
  if (result.updated) {
    showSuccess(result.message);
  } else {
    showInfo(result.message);
  }
};

const handleClearCache = async () => {
  showInfo('Nettoyage du cache et réinitialisation en cours...', 1500);
  setTimeout(async () => {
    await clearCacheAndReload();
  }, 400);
};

const checkMultipleIdentities = async () => {
  if (!authStore.isAuthenticated) return;
  try {
    const data = await authStore.fetchMyIdentities();
    identitiesCount.value = data.length;
  } catch (error) {
    console.warn("Erreur chargement identités dans profil:", error);
  }
};

onIonViewWillEnter(() => {
  checkMultipleIdentities();
  void memberAvatarStore.fetchAvatars();
});

const handleSaveAvatar = async (avatar: MemberAvatarConfig) => {
  if (activeMemberId.value <= 0) return;
  try {
    await memberAvatarStore.saveAvatar(activeMemberId.value, avatar);
    showAvatarModal.value = false;
    showSuccess('Avatar mis à jour !');
  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : "Erreur lors de l'enregistrement de l'avatar."
    );
  }
};

const identityTypeText = computed(() => {
  const type = authStore.selectedIdentity?.type;
  if (type === 'admin') return 'Administrateur';
  if (type === 'representative') return 'Responsable Légal';
  return 'Adhérent';
});

const identityBadgeClass = computed(() => {
  const type = authStore.selectedIdentity?.type;
  if (type === 'admin') return 'dame-badge--admin';
  if (type === 'representative') return 'dame-badge--rep';
  return 'dame-badge--member';
});

const hasAssociatedMembers = computed(() => {
  const members = authStore.selectedIdentity?.associated_members;
  return Array.isArray(members) && members.length > 0;
});

const hasMultipleIdentities = computed(() => {
  return identitiesCount.value > 1;
});

const goToLogin = () => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  router.push('/login');
};

const goToRegister = () => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  router.push('/register');
};

const changeIdentity = () => {
  router.push('/select-person');
};

const goToAdmin = () => {
  authStore.adminMode = true;
  ionRouter.navigate('/admin/dashboard', 'root', 'replace');
};

const handleLogout = () => {
  authStore.logout();
};

onIonViewWillLeave(() => {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
});
</script>
