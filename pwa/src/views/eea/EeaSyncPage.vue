<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Synchronisation & Poste</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper eea-container">
        <!-- État local & Stockage persistant -->
        <ion-card class="eea-hero-card">
          <ion-card-header>
            <ion-card-title>{{ sessionStore.authMeta?.deviceName || 'Appareil EEA' }}</ion-card-title>
            <ion-card-subtitle>
              Mode {{ sessionStore.mode === 'club' ? 'Club (partagé)' : 'Individuel' }}
              · Catalogue : {{ sessionStore.catalogVersion || 'Non synchronisé' }}
            </ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <div class="eea-manifest-stats">
              <div class="eea-stat-pill">
                <span class="eea-stat-value">{{ sessionStore.pendingOutboxCount }}</span>
                <span class="eea-stat-label">Validations en attente</span>
              </div>
              <div class="eea-stat-pill">
                <span class="eea-stat-value">{{ sessionStore.pendingGamesCount }}</span>
                <span class="eea-stat-label">Parties en attente</span>
              </div>
            </div>

            <p v-if="sessionStore.syncState?.lastSyncAt">
              Dernière synchronisation : {{ formatDate(sessionStore.syncState.lastSyncAt) }}
            </p>
            <p class="ion-margin-top">
              Stockage persistant :
              <ion-badge :color="sessionStore.storageDiagnostic.persisted ? 'success' : 'warning'">
                {{ sessionStore.storageDiagnostic.persisted ? 'Garanti' : 'Non garanti' }}
              </ion-badge>
              <span v-if="sessionStore.storageDiagnostic.quotaBytes > 0">
                ({{ formatMb(sessionStore.storageDiagnostic.usageBytes) }} / {{ formatMb(sessionStore.storageDiagnostic.quotaBytes) }})
              </span>
            </p>
          </ion-card-content>
        </ion-card>

        <!-- Phase 1 : Prévisualisation Manifeste (Dry-Run) -->
        <ion-card class="eea-hero-card">
          <ion-card-header>
            <ion-card-title>Synchronisation manuelle</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div v-if="!preview && !isSyncing">
              <p>Aucune requête réseau n'est envoyée sans ton accord. Vérifie les nouveautés avant de télécharger.</p>
              <ion-button
                expand="block"
                color="primary"
                class="ion-margin-top"
                :disabled="isChecking"
                @click="handleCheckManifest"
              >
                <ion-spinner v-if="isChecking" name="crescent" class="ion-margin-end"></ion-spinner>
                {{ isChecking ? 'Vérification...' : 'Vérifier et préparer la synchronisation' }}
              </ion-button>
            </div>

            <!-- Récapitulatif bloc unique (App + Base) -->
            <div v-if="preview && !isSyncing">
              <p><strong>Aperçu de la synchronisation :</strong></p>
              <ul>
                <li v-if="preview.hasAppUpdate">
                  Mise à jour application : v{{ preview.localAppVersion }} → v{{ preview.remoteAppVersion || 'nouvelle' }}
                </li>
                <li>Progressions à envoyer : {{ preview.pendingProgressCount }}</li>
                <li>Parties à envoyer : {{ preview.pendingGamesCount }}</li>
                <li v-if="preview.pendingAvatarsCount > 0">Avatars à envoyer : {{ preview.pendingAvatarsCount }}</li>
                <li>Cours modifiés : {{ preview.manifest.delta.changed_course_ids.length }}</li>
                <li>Contenus à télécharger : {{ preview.manifest.delta.changed_content_ids.length }}</li>
                <li>Images à mettre en cache : {{ preview.manifest.delta.media_urls_count }}</li>
                <li>Volume estimé : ~{{ preview.manifest.delta.estimated_payload_kb }} Ko</li>
              </ul>

              <p v-if="preview.isAppVersionBlocked" class="eea-pin-error">
                Une mise à jour minimale (v{{ preview.manifest.min_required_app_version }}) est requise mais pas encore disponible sur le serveur.
              </p>

              <div class="ion-margin-top">
                <ion-button
                  expand="block"
                  color="success"
                  :disabled="preview.isAppVersionBlocked"
                  @click="handleConfirmSync"
                >
                  Confirmer la synchronisation
                </ion-button>
                <ion-button
                  expand="block"
                  fill="outline"
                  color="medium"
                  class="ion-margin-top"
                  @click="preview = null"
                >
                  Annuler / Rester sur cette version
                </ion-button>
              </div>
            </div>

            <!-- Progression 4 étapes -->
            <div v-if="isSyncing" class="eea-sync-step-box">
              <div class="eea-sync-step-label">
                <span>{{ syncStepMessage }}</span>
                <span>{{ syncStepIndex }}/{{ syncTotalSteps }}</span>
              </div>
              <ion-progress-bar :value="syncStepIndex / syncTotalSteps"></ion-progress-bar>
            </div>

            <p v-if="errorMsg" class="eea-pin-error">{{ errorMsg }}</p>
            <p v-if="successMsg" class="ion-margin-top"><strong>{{ successMsg }}</strong></p>
          </ion-card-content>
        </ion-card>

        <!-- Réglages du poste Club -->
        <ion-card v-if="sessionStore.mode === 'club'" class="eea-hero-card">
          <ion-card-header>
            <ion-card-title>Sécurité du poste Club</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-item>
              <ion-input
                v-model.number="inactivityMinutes"
                label="Verrouillage auto élève (minutes)"
                label-placement="stacked"
                type="number"
                min="1"
                max="120"
              ></ion-input>
            </ion-item>
            <ion-button
              expand="block"
              fill="outline"
              class="ion-margin-top"
              @click="handleSaveInactivity"
            >
              Enregistrer le délai
            </ion-button>
          </ion-card-content>
        </ion-card>

        <!-- Réinitialisation complète -->
        <ion-card class="eea-hero-card">
          <ion-card-content>
            <ion-button
              expand="block"
              fill="outline"
              color="danger"
              @click="handleResetDevice"
            >
              Réinitialiser ce poste (effacer les données locales)
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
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
  IonBadge,
  IonButton,
  IonSpinner,
  IonProgressBar,
  IonItem,
  IonInput,
  alertController,
  onIonViewWillEnter,
} from '@ionic/vue';
import { useEeaSessionStore } from '@/stores/eeaSession';
import { useApprentissageStore } from '@/stores/apprentissage';
import {
  SyncEngine,
  DeviceRevokedError,
  type SyncPreviewSummary,
} from '@/services/offline/SyncEngine';

const router = useRouter();
const sessionStore = useEeaSessionStore();
const apprentissageStore = useApprentissageStore();
const syncEngine = new SyncEngine();

const isChecking = ref(false);
const isSyncing = ref(false);
const preview = ref<SyncPreviewSummary | null>(null);
const errorMsg = ref('');
const successMsg = ref('');
const syncStepMessage = ref('');
const syncStepIndex = ref(0);
const syncTotalSteps = ref(4);
const inactivityMinutes = ref(15);

onIonViewWillEnter(async () => {
  preview.value = null;
  errorMsg.value = '';
  successMsg.value = '';
  await sessionStore.loadFromDb();
  inactivityMinutes.value = sessionStore.authMeta?.inactivityMinutes || 15;
});

const formatDate = (iso: string): string => {
  try {
    return new Date(iso).toLocaleString('fr-FR');
  } catch {
    return iso;
  }
};

const formatMb = (bytes: number): string => {
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

const handleRevocation = async (err: DeviceRevokedError) => {
  if (err.allowFinalFlush) {
    try {
      await syncEngine.pushOutboxProgress();
      await syncEngine.pushLocalGames();
    } catch {
      // Ignorer si l'envoi final échoue
    }
  }
  await sessionStore.lockAndPurge(err.message);
  await router.replace('/activation');
};

const handleCheckManifest = async () => {
  isChecking.value = true;
  errorMsg.value = '';
  successMsg.value = '';
  try {
    preview.value = await syncEngine.prepareSync();
  } catch (err) {
    if (err instanceof DeviceRevokedError) {
      await handleRevocation(err);
      return;
    }
    errorMsg.value =
      err instanceof Error
        ? err.message
        : 'Impossible de contacter le serveur.';
  } finally {
    isChecking.value = false;
  }
};

const handleConfirmSync = async () => {
  if (!preview.value) return;
  isSyncing.value = true;
  errorMsg.value = '';
  successMsg.value = '';
  try {
    await syncEngine.executeSync(preview.value, (ev) => {
      syncStepMessage.value = ev.message;
      syncStepIndex.value = ev.stepIndex;
      syncTotalSteps.value = ev.totalSteps;
    });
    preview.value = null;
    await sessionStore.loadFromDb();
    await apprentissageStore.fetchParcours(true);
    await apprentissageStore.fetchProgression(true);
    successMsg.value = 'Synchronisation terminée avec succès.';
  } catch (err) {
    if (err instanceof DeviceRevokedError) {
      await handleRevocation(err);
      return;
    }
    errorMsg.value =
      err instanceof Error ? err.message : 'Erreur pendant la synchronisation.';
  } finally {
    isSyncing.value = false;
  }
};

const handleSaveInactivity = async () => {
  await sessionStore.updateInactivityMinutes(inactivityMinutes.value);
  successMsg.value = 'Délai de verrouillage mis à jour.';
};

const handleResetDevice = async () => {
  const alert = await alertController.create({
    header: 'Réinitialiser ce poste ?',
    message:
      'Toutes les données locales (cours, profils et progressions non synchronisées) seront effacées.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: 'Effacer et réinitialiser',
        role: 'destructive',
        handler: async () => {
          await sessionStore.resetDeviceCompletely();
          await router.replace('/activation');
        },
      },
    ],
  });
  await alert.present();
};
</script>
