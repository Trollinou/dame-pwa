<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>{{ decodeHtmlEntities(contenuActuel?.titre) || 'Contenu' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="retourAuCours" title="Liste du cours">
            <ion-icon slot="icon-only" :icon="listOutline"></ion-icon>
          </ion-button>
          <ion-button @click="retourChapitresList" title="Cours & Parcours">
            <ion-icon slot="icon-only" :icon="libraryOutline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content 
      ref="ionContentRef" 
      :fullscreen="true" 
      class="ion-padding contenu-ion-content"
      :class="{ 'has-series-footer': aSeriesFooter }"
    >
      <div class="safe-area-wrapper">
        <div v-if="isPageLoading" class="ion-text-center ion-padding spinner-container">
          <ion-spinner name="crescent"></ion-spinner>
          <p>Chargement du contenu...</p>
        </div>

        <div v-else-if="contenuActuel" class="exercice-container">
          <!-- Rendu d'une leçon -->
          <div v-if="contenuActuel.post_type === 'roi_lecon'" class="lecon-wrapper">
            <LeconReader
              :key="contenuActuel.id"
              :title="decodeHtmlEntities(contenuActuel.titre)"
              :typeLabel="getContenuTypeLabel(contenuActuel) || 'Leçon'"
              :chapitreNiveauLabel="formatChapitreNiveauLabel(contenuActuel.chapitre_nom, contenuActuel.niveau)"
              :contenuHtml="contenuActuel.contenu_html || ''"
              :isAlreadyCompleted="estReussi"
              @success="onSuccess"
            />
          </div>

          <!-- Rendu d'une vidéo -->
          <div v-else-if="contenuActuel.post_type === 'roi_video'" class="video-wrapper">
            <ion-card v-if="isOfflineVideoBlocked" class="offline-video-card ion-margin-bottom">
              <ion-card-header>
                <ion-card-title>Vidéo indisponible hors-ligne</ion-card-title>
              </ion-card-header>
              <ion-card-content>
                <p>Cette vidéo nécessite une connexion internet pour être visionnée.</p>
                <p v-if="contenuActuel.contenu_html" class="ion-margin-top" v-safe-html="contenuActuel.contenu_html"></p>
                <ion-button
                  expand="block"
                  color="primary"
                  class="ion-margin-top"
                  @click="passerVideoHorsLigne"
                >
                  Passer cet élément pour continuer
                </ion-button>
              </ion-card-content>
            </ion-card>
            <VideoReader
              v-else
              :key="contenuActuel.id"
              :title="decodeHtmlEntities(contenuActuel.titre)"
              :typeLabel="getContenuTypeLabel(contenuActuel) || 'Vidéo'"
              :chapitreNiveauLabel="formatChapitreNiveauLabel(contenuActuel.chapitre_nom, contenuActuel.niveau)"
              :videoId="contenuActuel.video_id"
              :videoUrl="contenuActuel.video_url"
              :duree="contenuActuel.duree"
              :contenuHtml="contenuActuel.contenu_html"
              :isAlreadyCompleted="estReussi"
              @success="onSuccess"
            />
          </div>

          <!-- Rendu d'un exercice -->
          <div v-else-if="contenuActuel.post_type === 'roi_exercice'">
            <ContentHeader
              v-if="isHeaderManagedByShell"
              :title="decodeHtmlEntities(contenuActuel.titre)"
              :typeLabel="getContenuTypeLabel(contenuActuel) || 'Exercice'"
              :chapitreNiveauLabel="formatChapitreNiveauLabel(contenuActuel.chapitre_nom, contenuActuel.niveau)"
              :consigne="headerState.consigne"
              :stepBadgeText="headerState.stepBadgeText"
              :hideSubPanel="headerState.hideSubPanel"
            />
            <component 
              v-if="contenuActuel.type !== undefined && getComposantExercice(contenuActuel.type)"
              :is="getComposantExercice(contenuActuel.type)" 
              :config="contenuActuel.config"
              :id="contenuActuel.id"
              :key="contenuActuel.id"
              @success="onSuccess"
            />
            <div v-else class="ion-text-center ion-padding error-container">
              <p>Type d'exercice non supporté (Type {{ contenuActuel.type }}).</p>
            </div>
          </div>

          <!-- Feedback pédagogique détaillé de l'entraîneur (centralisé) -->
          <LearningFeedbackCallout
            v-if="coachFeedback"
            :type="coachFeedback.type"
            :title="coachFeedback.title"
            :text="coachFeedback.text"
            :icon="coachFeedback.icon"
            class="ion-margin-top"
          />

          <!-- Success Card (pour les leçons, vidéos et types d'exercices n'utilisant pas SeriesCardFooter) -->
          <transition name="fade">
            <ion-card v-if="estReussi && !aSeriesFooter" class="success-card ion-margin-top">
              <ion-card-header>
                <ion-card-title class="success-title">
                  {{ contenuActuel.post_type === 'roi_lecon' ? '🎉 Leçon terminée !' : (contenuActuel.post_type === 'roi_video' ? '🎉 Vidéo visionnée !' : '🎉 Exercice réussi !') }}
                </ion-card-title>
              </ion-card-header>
              <ion-card-content>
                <p class="success-subtitle">
                  {{ contenuActuel.post_type === 'roi_lecon' ? 'Tu as validé cette leçon avec succès.' : (contenuActuel.post_type === 'roi_video' ? 'Tu as terminé le visionnage de cette vidéo.' : 'Félicitations, tu as trouvé la bonne séquence de coups.') }}
                </p>
                <div class="action-buttons ion-margin-top">
                  <ion-button 
                    v-if="prochainElement" 
                    expand="block" 
                    color="success" 
                    class="next-btn"
                    @click="allerAuSuivant"
                  >
                    {{ prochainElement.type === 'roi_lecon' ? 'Leçon suivante' : (prochainElement.type === 'roi_video' ? 'Vidéo suivante' : 'Exercice suivant') }}
                  </ion-button>
                  <ion-button 
                    v-else-if="prochainCours"
                    expand="block" 
                    color="success" 
                    @click="allerAuSuivant"
                  >
                    Cours suivant : {{ decodeHtmlEntities(prochainCours.titre) }}
                  </ion-button>
                  <ion-button 
                    v-else
                    expand="block" 
                    color="success" 
                    @click="allerAuSuivant"
                  >
                    Terminer le cours
                  </ion-button>
                  <ion-button 
                    v-if="coursParentInfo"
                    expand="block" 
                    fill="outline" 
                    color="medium" 
                    @click="retourAuCours"
                  >
                    Retour au cours
                  </ion-button>
                </div>
              </ion-card-content>
            </ion-card>
          </transition>
        </div>

        <div v-else class="ion-text-center ion-padding error-container">
          <p>Impossible de charger ce contenu.</p>
        </div>
      </div>
    </ion-content>

    <!-- Footer Fixe Unifié pour les Exercices utilisant SeriesCardFooter -->
    <ion-footer v-show="!isPageLoading && aSeriesFooter" class="exercise-ion-footer">
      <div ref="footerPortalRef" class="exercise-footer-portal"></div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonSpinner,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonIcon,
  IonFooter,
  useIonRouter
} from '@ionic/vue';
import { ref, computed, watch, onUnmounted, provide, nextTick, defineAsyncComponent } from 'vue';
import type { Component, ComponentPublicInstance } from 'vue';
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router';
import { useApprentissageStore } from '@/stores/apprentissage';
import { useLearningNavigation } from '@/composables/learning/useLearningNavigation';
import { EXERCISE_NAVIGATION_KEY } from '@/composables/learning/useExerciseNavigation';
import { provideExerciseHeader } from '@/composables/learning/useExerciseHeader';
import { provideExerciseFeedback } from '@/composables/learning/useExerciseFeedback';
import { fireExerciseCelebration } from '@/composables/learning/useCelebration';
import ContentHeader from '@/components/learning/ContentHeader.vue';
import LearningFeedbackCallout from '@/components/learning/LearningFeedbackCallout.vue';

const TypeABCDaire = defineAsyncComponent(() => import('./types/TypeABCDaire.vue'));
const Type100Commandements = defineAsyncComponent(() => import('./types/Type100Commandements.vue'));
const TypePopEchecs = defineAsyncComponent(() => import('./types/TypePopEchecs.vue'));
const TypePartieHeros = defineAsyncComponent(() => import('./types/TypePartieHeros.vue'));
const TypePosiPlan = defineAsyncComponent(() => import('./types/TypePosiPlan.vue'));
const TypeAssociPlan = defineAsyncComponent(() => import('./types/TypeAssociPlan.vue'));
const TypeMarcheHeros = defineAsyncComponent(() => import('./types/TypeMarcheHeros.vue'));
const TypeVisionChecs = defineAsyncComponent(() => import('./types/TypeVisionChecs.vue'));
const TypeParcours = defineAsyncComponent(() => import('./types/TypeParcours.vue'));
const TypeEchecEval = defineAsyncComponent(() => import('./types/TypeEchecEval.vue'));
const TypeClassEchecs = defineAsyncComponent(() => import('./types/TypeClassEchecs.vue'));
const TypeQuiSuisJe = defineAsyncComponent(() => import('./types/TypeQuiSuisJe.vue'));
const TypeOuvreBoite = defineAsyncComponent(() => import('./types/TypeOuvreBoite.vue'));
const TypeCapOuPasCap = defineAsyncComponent(() => import('./types/TypeCapOuPasCap.vue'));
const TypeJugementFinal = defineAsyncComponent(() => import('./types/TypeJugementFinal.vue'));
const TypeDestinationFinale = defineAsyncComponent(() => import('./types/TypeDestinationFinale.vue'));
const LeconReader = defineAsyncComponent(() => import('@/components/learning/LeconReader.vue'));
const VideoReader = defineAsyncComponent(() => import('@/components/learning/VideoReader.vue'));
import type { ContenuResponse, CoursItem, PlaylistItem } from '@/types/roi';
import { listOutline, libraryOutline } from 'ionicons/icons';
import { decodeHtmlEntities, getContenuTypeLabel, formatChapitreNiveauLabel } from '@/utils/stringUtils';

const route = useRoute();
const router = useRouter();
const ionRouter = useIonRouter();
const apprentissageStore = useApprentissageStore();
const learningNav = useLearningNavigation();
const isLoading = ref(true);
const isPageLoading = computed(() => isLoading.value || apprentissageStore.isContenuLoading);
const estReussi = ref(false);
const contenuActuel = computed<ContenuResponse | null>(() => apprentissageStore.contenuActuel);

const isOfflineVideoBlocked = computed(() => {
  if (!apprentissageStore.isOfflineMode || contenuActuel.value?.post_type !== 'roi_video') {
    return false;
  }
  return typeof navigator === 'undefined' ? true : !navigator.onLine;
});

const aSeriesFooter = computed(() => {
  if (isOfflineVideoBlocked.value) {
    return false;
  }
  return (
    contenuActuel.value?.post_type === 'roi_video' ||
    contenuActuel.value?.post_type === 'roi_lecon' ||
    contenuActuel.value?.post_type === 'roi_exercice'
  );
});

const footerPortalRef = ref<HTMLElement | null>(null);
const ionContentRef = ref<ComponentPublicInstance | null>(null);

provide('exerciseFooterPortal', footerPortalRef);
const {
  state: headerState,
  isManagedByShell: isHeaderManagedByShell,
  resetHeaderState
} = provideExerciseHeader();
const { coachFeedback, clearCoachFeedback } = provideExerciseFeedback();

const coursParentInfo = computed<{ cours: CoursItem; idx: number } | null>(() => {
  if (!contenuActuel.value || apprentissageStore.parcours.length === 0) {
    return null;
  }
  for (const cours of apprentissageStore.parcours) {
    const idx = cours.playlist.findIndex(item => item.id === contenuActuel.value?.id);
    if (idx !== -1) {
      return { cours, idx };
    }
  }
  return null;
});

const prochainElement = computed<PlaylistItem | null>(() => {
  const info = coursParentInfo.value;
  if (!info) return null;
  const { cours, idx } = info;
  if (idx < cours.playlist.length - 1) {
    return cours.playlist[idx + 1] || null;
  }
  return null;
});

const prochainCours = computed<CoursItem | null>(() => {
  if (!coursParentInfo.value) return null;
  return apprentissageStore.getProchainCours(coursParentInfo.value.cours.id);
});

const chapitresListRoute = computed(() => {
  if (!coursParentInfo.value) {
    return learningNav.coursListPath.value;
  }
  const { niveau, chapitre_nom } = coursParentInfo.value.cours;
  return {
    path: learningNav.coursListPath.value,
    query: {
      niveau: String(niveau),
      chapitre: chapitre_nom
    }
  };
});

const EXERCISE_COMPONENTS: Record<number, Component> = {
  1: Type100Commandements,
  2: TypePopEchecs,
  3: TypeABCDaire,
  4: TypePartieHeros,
  5: TypePosiPlan,
  6: TypeAssociPlan,
  7: TypeMarcheHeros,
  8: TypeVisionChecs,
  9: TypeParcours,
  10: TypeEchecEval,
  11: TypeClassEchecs,
  12: TypeQuiSuisJe,
  13: TypeOuvreBoite,
  14: TypeCapOuPasCap,
  15: TypeJugementFinal,
  16: TypeDestinationFinale,
};

const getComposantExercice = (type: number): Component | null => {
  return EXERCISE_COMPONENTS[type] ?? null;
};

const startTime = ref<number>(Date.now());

const getElapsedTimeSeconds = (): number => {
  return Math.max(1, Math.round((Date.now() - startTime.value) / 1000));
};

let currentValidationPromise: Promise<void> | null = null;

const onSuccess = async (): Promise<void> => {
  if (estReussi.value && currentValidationPromise) {
    await currentValidationPromise;
    return;
  }
  estReussi.value = true;
  // Déclencher la célébration pour les leçons et les exercices n'ayant pas SeriesCardFooter
  if (!aSeriesFooter.value) {
    fireExerciseCelebration();
  }
  if (contenuActuel.value) {
    const idToValidate = contenuActuel.value.id;
    const elapsed = getElapsedTimeSeconds();
    currentValidationPromise = apprentissageStore.validerElement(idToValidate, elapsed);
    await currentValidationPromise;
  }
};

const validerContenu = async () => {
  await onSuccess();
};
const validerLecon = validerContenu;

const allerAuSuivant = async () => {
  if (currentValidationPromise) {
    try {
      await currentValidationPromise;
    } catch {
      // ignore
    }
  }
  if (prochainElement.value) {
    router.replace(learningNav.contenuPath(prochainElement.value.id));
  } else if (prochainCours.value) {
    ionRouter.navigate(learningNav.coursPath(prochainCours.value.id), 'back', 'replace');
  } else {
    const targetPath = router.resolve(chapitresListRoute.value).fullPath;
    ionRouter.navigate(targetPath, 'back', 'replace');
  }
};

const passerVideoHorsLigne = async () => {
  if (!contenuActuel.value) return;
  await apprentissageStore.skipVideoLocally(contenuActuel.value.id);
  await allerAuSuivant();
};

const retourAuCours = async () => {
  if (currentValidationPromise) {
    try {
      await currentValidationPromise;
    } catch {
      // ignore
    }
  }
  if (coursParentInfo.value) {
    ionRouter.navigate(learningNav.coursPath(coursParentInfo.value.cours.id), 'back', 'replace');
  } else {
    ionRouter.navigate(learningNav.coursListPath.value, 'back', 'replace');
  }
};

const retourChapitresList = async () => {
  if (currentValidationPromise) {
    try {
      await currentValidationPromise;
    } catch {
      // ignore
    }
  }
  const targetPath = router.resolve(chapitresListRoute.value).fullPath;
  ionRouter.navigate(targetPath, 'back', 'replace');
};

// Garantit que toute navigation (header, back-button, navigateur) attend la validation de progression en cours
onBeforeRouteLeave(async () => {
  if (currentValidationPromise) {
    try {
      await currentValidationPromise;
    } catch {
      // ignore
    }
  }
});

// Contexte de navigation fourni à SeriesCardFooter pour les exercices
provide(EXERCISE_NAVIGATION_KEY, {
  hasNext: computed(() => !!prochainElement.value),
  nextLabel: computed(() => {
    if (!prochainElement.value) {
      return prochainCours.value ? 'Cours suivant' : 'Terminer le cours';
    }
    if (prochainElement.value.type === 'roi_lecon') {
      return 'Leçon suivante';
    }
    if (prochainElement.value.type === 'roi_video') {
      return 'Vidéo suivante';
    }
    return 'Exercice suivant';
  }),
  hasCourse: computed(() => !!coursParentInfo.value),
  courseUrl: computed(() => {
    if (coursParentInfo.value) {
      return learningNav.coursPath(coursParentInfo.value.cours.id);
    }
    return learningNav.coursListPath.value;
  }),
  onNext: allerAuSuivant,
  onCourse: retourAuCours,
  onSuccess: onSuccess,
});

const loadContenu = async (idVal: string | string[] | number) => {
  isLoading.value = true;
  estReussi.value = false;
  currentValidationPromise = null;
  resetHeaderState();
  clearCoachFeedback();
  startTime.value = Date.now();
  const id = typeof idVal === 'number' ? idVal : parseInt(Array.isArray(idVal) ? idVal[0] : idVal, 10);
  if (!isNaN(id)) {
    await apprentissageStore.fetchContenu(id);
    if (apprentissageStore.parcours.length === 0) {
      await apprentissageStore.fetchParcours();
    }
    if (apprentissageStore.elementsValides.length === 0) {
      await apprentissageStore.fetchProgression();
    }
    if (
      (contenuActuel.value?.post_type === 'roi_lecon' || contenuActuel.value?.post_type === 'roi_video') &&
      apprentissageStore.elementsValides.includes(id)
    ) {
      estReussi.value = true;
    }
  }
  isLoading.value = false;
  nextTick(() => {
    ionContentRef.value?.$el?.scrollToTop?.(0);
  });
};

watch(
  () => route.params.id,
  async (newId) => {
    if (newId && (route.path.startsWith('/tabs/apprentissage/contenu/') || route.path.startsWith('/apprendre/contenu/'))) {
      await loadContenu(newId);
    }
  },
  { immediate: true }
);

watch(
  () => contenuActuel.value,
  (newContenu) => {
    if (newContenu?.titre) {
      document.title = decodeHtmlEntities(newContenu.titre);
    } else {
      document.title = 'Contenu';
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  document.title = 'Echiquier Lédonien';
});
</script>
