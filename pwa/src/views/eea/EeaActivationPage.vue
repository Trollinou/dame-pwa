<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Activation EEA</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper eea-container">
        <!-- Garde iOS Safari non installé -->
        <ion-card v-if="isIosNonStandalone" class="eea-ios-guide-card">
          <ion-card-header>
            <ion-card-title>Installation requise sur iPhone / iPad</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p>
              Sur iOS, le stockage hors-ligne n'est conservé durablement que si l'application est ajoutée à l'écran d'accueil.
            </p>
            <ol class="ion-margin-top">
              <li>Appuie sur le bouton <strong>Partager</strong> de Safari.</li>
              <li>Choisis <strong>Sur l'écran d'accueil</strong>.</li>
              <li>Ouvre l'icône <strong>EEA</strong> créée sur ton écran d'accueil pour activer le mode hors-ligne.</li>
            </ol>
          </ion-card-content>
        </ion-card>

        <template v-else>
          <!-- Alerte si poste verrouillé / révoqué -->
          <ion-card v-if="sessionStore.isLocked" class="eea-locked-card ion-margin-bottom">
            <ion-card-header>
              <ion-card-title>Poste verrouillé</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <p>{{ sessionStore.lockReason || "L'accès hors-ligne de cet appareil a été révoqué ou a expiré." }}</p>
              <p class="ion-margin-top">Tu peux réactiver cet appareil ci-dessous.</p>
            </ion-card-content>
          </ion-card>

          <ion-card class="eea-hero-card">
            <ion-card-header>
              <ion-card-title>École d'Échecs Autonome</ion-card-title>
              <ion-card-subtitle>Activation hors-ligne du poste</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <ion-segment v-model="activationWay" class="ion-margin-bottom">
                <ion-segment-button value="wp">
                  <ion-label>Compte Club</ion-label>
                </ion-segment-button>
                <ion-segment-button value="pairing">
                  <ion-label>Code d'appairage</ion-label>
                </ion-segment-button>
              </ion-segment>

              <!-- Voie A : Login WordPress unifié -->
              <form v-if="activationWay === 'wp'" @submit.prevent="handleActivate">
                <ion-item>
                  <ion-input
                    v-model="wpUsername"
                    label="Identifiant ou email"
                    label-placement="stacked"
                    :autocorrect="false"
                    autocomplete="off"
                    autocapitalize="off"
                    placeholder="prenom.nom"
                  ></ion-input>
                </ion-item>
                <ion-item>
                  <ion-input
                    v-model="wpPassword"
                    label="Mot de passe"
                    label-placement="stacked"
                    type="password"
                    :autocorrect="false"
                    autocomplete="off"
                  ></ion-input>
                </ion-item>
                <ion-item>
                  <ion-input
                    v-model="deviceName"
                    label="Nom de cet appareil"
                    label-placement="stacked"
                    :autocorrect="false"
                    autocomplete="off"
                    placeholder="Tablette Léo / PC Salle 1"
                  ></ion-input>
                </ion-item>
                <ion-item>
                  <ion-select v-model="requestedMode" label="Mode d'exploitation" label-placement="stacked">
                    <ion-select-option value="individual">Mode Individuel (Personnel / Famille)</ion-select-option>
                    <ion-select-option value="club">Mode Club (Poste partagé)</ion-select-option>
                  </ion-select>
                </ion-item>
                <ion-item v-if="requestedMode === 'club'">
                  <ion-input
                    v-model="clubPin"
                    label="Code PIN Entraîneur (4 à 6 chiffres)"
                    label-placement="stacked"
                    type="password"
                    inputmode="numeric"
                    :maxlength="6"
                    :autocorrect="false"
                    autocomplete="off"
                    placeholder="••••"
                  ></ion-input>
                </ion-item>
              </form>

              <!-- Voie B : Code d'appairage Club -->
              <form v-else @submit.prevent="handleActivate">
                <p class="ion-margin-bottom">
                  Saisis le code à 8 caractères généré par un entraîneur dans WordPress (valable 15 minutes).
                </p>
                <ion-item>
                  <ion-input
                    v-model="pairingCode"
                    label="Code d'appairage Club"
                    label-placement="stacked"
                    :autocorrect="false"
                    autocomplete="off"
                    autocapitalize="characters"
                    :maxlength="12"
                    placeholder="ABCD2345"
                  ></ion-input>
                </ion-item>
                <ion-item>
                  <ion-input
                    v-model="deviceName"
                    label="Nom du poste"
                    label-placement="stacked"
                    :autocorrect="false"
                    autocomplete="off"
                    placeholder="PC Salle 1"
                  ></ion-input>
                </ion-item>
                <ion-item>
                  <ion-input
                    v-model="clubPin"
                    label="Code PIN Entraîneur local (4 à 6 chiffres)"
                    label-placement="stacked"
                    type="password"
                    inputmode="numeric"
                    :maxlength="6"
                    :autocorrect="false"
                    autocomplete="off"
                    placeholder="••••"
                  ></ion-input>
                </ion-item>
              </form>

              <div v-if="syncStepMessage" class="eea-sync-step-box">
                <div class="eea-sync-step-label">
                  <span>{{ syncStepMessage }}</span>
                  <span>{{ syncStepIndex }}/{{ syncTotalSteps }}</span>
                </div>
                <ion-progress-bar :value="syncStepIndex / syncTotalSteps"></ion-progress-bar>
              </div>

              <p v-if="errorMsg" class="eea-pin-error">{{ errorMsg }}</p>

              <ion-button
                expand="block"
                color="primary"
                class="ion-margin-top"
                :disabled="isSubmitting"
                @click="handleActivate"
              >
                <ion-spinner v-if="isSubmitting" name="crescent" class="ion-margin-end"></ion-spinner>
                {{ isSubmitting ? 'Activation & téléchargement...' : 'Activer et synchroniser' }}
              </ion-button>
            </ion-card-content>
          </ion-card>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonItem,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonSpinner,
  IonProgressBar,
} from '@ionic/vue';
import type { OfflineDeviceMode } from '@/types/roi';
import { useEeaSessionStore } from '@/stores/eeaSession';
import { SyncEngine } from '@/services/offline/SyncEngine';

const router = useRouter();
const sessionStore = useEeaSessionStore();
const syncEngine = new SyncEngine();

const activationWay = ref<'wp' | 'pairing'>('wp');
const wpUsername = ref('');
const wpPassword = ref('');
const pairingCode = ref('');
const deviceName = ref('Poste EEA');
const requestedMode = ref<OfflineDeviceMode>('individual');
const clubPin = ref('');
const isSubmitting = ref(false);
const errorMsg = ref('');
const syncStepMessage = ref('');
const syncStepIndex = ref(0);
const syncTotalSteps = ref(4);

const isIosNonStandalone = computed(() => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) {
    return false;
  }
  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    Boolean(navWithStandalone.standalone) ||
    window.matchMedia('(display-mode: standalone)').matches;
  return !isStandalone;
});

const handleActivate = async () => {
  if (isSubmitting.value) return;
  errorMsg.value = '';

  const trimmedName = deviceName.value.trim();
  if (!trimmedName) {
    errorMsg.value = "Indique un nom pour cet appareil.";
    return;
  }

  const needsPin =
    activationWay.value === 'pairing' || requestedMode.value === 'club';
  if (needsPin && !/^\d{4,6}$/.test(clubPin.value.trim())) {
    errorMsg.value = 'Le code PIN entraîneur doit comporter 4 à 6 chiffres.';
    return;
  }

  isSubmitting.value = true;
  try {
    let authMeta;
    if (activationWay.value === 'wp') {
      if (!wpUsername.value.trim() || !wpPassword.value) {
        throw new Error('Renseigne ton identifiant et ton mot de passe.');
      }
      authMeta = await syncEngine.activateWithWpCredentials({
        username: wpUsername.value.trim(),
        password: wpPassword.value,
        deviceName: trimmedName,
        requestedMode: requestedMode.value,
        clubPin: clubPin.value.trim() || undefined,
      });
      // Effacer le mot de passe de la mémoire réactive immédiatement
      wpPassword.value = '';
    } else {
      if (!pairingCode.value.trim()) {
        throw new Error("Renseigne le code d'appairage.");
      }
      authMeta = await syncEngine.activateWithPairingCode({
        pairingCode: pairingCode.value.trim(),
        deviceName: trimmedName,
        clubPin: clubPin.value.trim(),
      });
    }

    await sessionStore.saveActivationMeta(authMeta);

    // Synchronisation initiale obligatoire
    const preview = await syncEngine.prepareSync();
    await syncEngine.executeSync(preview, (ev) => {
      syncStepMessage.value = ev.message;
      syncStepIndex.value = ev.stepIndex;
      syncTotalSteps.value = ev.totalSteps;
    });

    await sessionStore.loadFromDb();

    if (
      sessionStore.mode === 'individual' &&
      sessionStore.profiles.length === 1 &&
      sessionStore.profiles[0]
    ) {
      sessionStore.selectProfile(sessionStore.profiles[0].memberId);
      await router.replace('/apprendre');
    } else {
      await router.replace('/profiles');
    }
  } catch (err) {
    errorMsg.value =
      err instanceof Error ? err.message : "Erreur lors de l'activation.";
  } finally {
    isSubmitting.value = false;
  }
};
</script>
