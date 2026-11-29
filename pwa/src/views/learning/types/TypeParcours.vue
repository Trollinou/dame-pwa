<template>
  <div class="exercice-type-parcours">
    <ParcoursViewer
      ref="viewerRef"
      :key="indexCourant"
      :fenDepart="currentParcours.fen_depart"
      :couleurJoueur="currentParcours.couleur_joueur"
      :variante="currentParcours.variante"
      :caseDepart="currentParcours.case_depart"
      :caseArrivee="currentParcours.case_arrivee"
      :pieceAttendue="currentParcours.piece_attendue"
      :shapes="computedShapes"
      :isSolved="isSolved"
      @solved="handleSolved"
      @feedback="handleFeedback"
    />

    <SeriesCardFooter
      :currentCard="indexCourant + 1"
      :totalCards="totalParcours"
      :isSolved="isSolved"
      :feedback="feedback"
      :pendingHint="pendingHint"
      :showReset="currentParcours.variante !== 'traces'"
      :nextText="indexCourant < totalParcours - 1 ? 'Parkour suivant' : 'Terminer l\'exercice'"
      @next="passerParcoursSuivant"
      @reset="reinitialiserParcours"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import ParcoursViewer from '@/components/learning/viewers/ParcoursViewer.vue';
import { useExerciseHeader } from '@/composables/learning/useExerciseHeader';
import SeriesCardFooter, { type CardFeedback } from '@/components/learning/SeriesCardFooter.vue';
import { getParcoursVariant } from '@/utils/parsers/parcoursVariants';
import type { DrawShape } from 'eg-chessboard';
import type { ExerciseType9Config } from '@/types/roi';

export interface ParcoursItemConfig {
  variante: string;
  description?: string;
  fen_depart: string;
  couleur_joueur: 'white' | 'black';
  case_depart?: string;
  case_arrivee?: string;
  piece_attendue?: string;
  shapes?: DrawShape[];
}

const props = defineProps<{
  config: ExerciseType9Config;
  id: number;
}>();

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const indexCourant = ref(0);
const isSolved = ref(false);
const feedback = ref<CardFeedback | null>(null);
const viewerRef = ref<InstanceType<typeof ParcoursViewer> | null>(null);

const seriesList = computed<ParcoursItemConfig[]>(() => {
  const series = (props.config as any)?.series;
  if (series && Array.isArray(series) && series.length > 0) {
    return series;
  }
  return [
    {
      variante: 'standard',
      fen_depart: '8/8/8/8/8/8/8/8 w - - 0 1',
      couleur_joueur: 'white',
      case_depart: 'a1',
      case_arrivee: 'h8',
      shapes: [],
    },
  ];
});

const totalParcours = computed(() => seriesList.value.length);

const currentParcours = computed<ParcoursItemConfig>(() => {
  return seriesList.value[indexCourant.value] || seriesList.value[0];
});

const isDeveloppementVariant = computed(() => {
  return currentParcours.value.variante === 'developpement';
});

const isCurrentLoop = computed(() => {
  if (isDeveloppementVariant.value) {
    return false;
  }
  return (
    !!currentParcours.value.case_depart &&
    (!currentParcours.value.case_arrivee ||
      currentParcours.value.case_depart.toLowerCase() ===
        currentParcours.value.case_arrivee.toLowerCase())
  );
});

const currentVariant = computed(() => {
  return getParcoursVariant(currentParcours.value.variante);
});

const consigneCourante = computed(() => {
  if (currentParcours.value.description && currentParcours.value.description.trim() !== '') {
    return currentParcours.value.description;
  }
  return currentVariant.value.getDefaultConsigne(
    currentParcours.value.case_arrivee || '',
    currentParcours.value.couleur_joueur,
    isCurrentLoop.value
  );
});

const pendingHint = computed(() => {
  return currentVariant.value.getPendingHint(
    currentParcours.value.case_arrivee || '',
    isCurrentLoop.value
  );
});

const exerciseHeader = useExerciseHeader();

watch(
  [consigneCourante, indexCourant, totalParcours],
  ([consigne, idx, total]) => {
    exerciseHeader?.setHeaderState({
      consigne,
      stepBadgeText: `Parkour ${idx + 1} / ${total}`,
    });
  },
  { immediate: true }
);

const computedShapes = computed<DrawShape[]>(() => {
  const baseShapes: DrawShape[] = currentParcours.value.shapes ? [...currentParcours.value.shapes] : [];

  // Pour la variante traces, on conserve uniquement les traces sans ajouter automatiquement de repères
  if (currentParcours.value.variante === 'traces') {
    return baseShapes;
  }

  if (currentParcours.value.case_depart) {
    const dep = currentParcours.value.case_depart.toLowerCase() as DrawShape['orig'];
    const alreadyDep = baseShapes.some((s) => s.orig === dep && !s.dest);
    if (!alreadyDep) {
      baseShapes.push({ orig: dep, brush: 'blue' });
    }
  }

  if (currentParcours.value.case_arrivee && !isCurrentLoop.value && !isDeveloppementVariant.value) {
    const arr = currentParcours.value.case_arrivee.toLowerCase() as DrawShape['orig'];
    const alreadyArr = baseShapes.some((s) => s.orig === arr && !s.dest);
    if (!alreadyArr) {
      baseShapes.push({ orig: arr, brush: 'green' });
    }
  }

  return baseShapes;
});

const handleFeedback = (fb: CardFeedback | null) => {
  feedback.value = fb;
};

const handleSolved = () => {
  isSolved.value = true;
};

const reinitialiserParcours = () => {
  feedback.value = null;
  viewerRef.value?.resetPosition();
};

const passerParcoursSuivant = () => {
  if (indexCourant.value < seriesList.value.length - 1) {
    indexCourant.value++;
    isSolved.value = false;
    feedback.value = null;
  } else {
    emit('success');
  }
};
</script>
