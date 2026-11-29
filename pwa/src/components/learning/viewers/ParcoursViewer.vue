<template>
  <div class="exercise-viewer-layout">
    <div class="chessboard-container">
      <Chessboard
        :key="boardKey"
        :fen="effectiveFen"
        :player-color="props.couleurJoueur"
        :orientation="props.couleurJoueur"
        :shapes="effectiveShapes as DrawShape[]"
        :view-only="isTracesVariant || isSolved"
        :board-config="{
          drawable: { enabled: false }
        }"
        @board-created="onBoardCreated"
        @move="handleMove"
      />
    </div>

    <!-- Palette de sélection des pièces pour la variante Traces -->
    <div v-if="isTracesVariant" class="traces-palette-section ion-margin-top">
      <p class="section-instruction">Sélectionne la pièce qui a laissé ces traces :</p>
      <div :class="['piece-palette', 'cg-board', `piece-set-${chessPreferences.pieceSet || 'cburnett'}`]">
        <button
          v-for="item in tracesPieces"
          :key="item.role"
          type="button"
          class="piece-btn"
          :class="{ 'is-selected': selectedPieceRole === item.role }"
          :disabled="isSolved"
          :aria-label="item.label"
          @click="handleSelectTracesPiece(item.role)"
        >
          <piece :class="['piece', item.cgClass, 'white']"></piece>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { Chessboard } from '@/components/shared/Chessboard';
import type { DrawShape, Move, Key } from 'eg-chessboard';
import {
  getParcoursVariant,
  extractPieceTypeFromFen,
  extractDeveloppementTargetSquare,
  getPieceRoleLabel,
  removePieceFromSquareInFen,
  type ParcoursBoardApi
} from '@/utils/parsers/parcoursVariants';
import { LoopTracker, extractOpponentPieceSquare } from '@/utils/parsers/LoopTracker';
import { useChessPreferencesStore } from '@/stores/chessPreferences';
import type { CardFeedback } from '@/components/learning/SeriesCardFooter.vue';

const chessPreferences = useChessPreferencesStore();

const props = defineProps<{
  fenDepart: string;
  couleurJoueur: 'white' | 'black';
  variante: string;
  caseDepart?: string;
  caseArrivee?: string;
  pieceAttendue?: string;
  shapes: DrawShape[];
  isSolved?: boolean;
}>();

const emit = defineEmits<{
  (e: 'solved'): void;
  (e: 'feedback', feedback: CardFeedback | null): void;
  (e: 'success'): void;
}>();

const boardApi = ref<ParcoursBoardApi | null>(null);
const boardKey = ref(0);
const selectedPieceRole = ref<string | null>(null);
const loopTracker = ref<LoopTracker | null>(null);
const currentFen = ref('');

const tracesPieces = [
  { role: 'k', cgClass: 'king', label: 'Roi' },
  { role: 'q', cgClass: 'queen', label: 'Dame' },
  { role: 'r', cgClass: 'rook', label: 'Tour' },
  { role: 'b', cgClass: 'bishop', label: 'Fou' },
  { role: 'n', cgClass: 'knight', label: 'Cavalier' },
  { role: 'p', cgClass: 'pawn', label: 'Pion' },
];

const isTracesVariant = computed(() => props.variante === 'traces');
const isDeveloppementVariant = computed(() => props.variante === 'developpement');

const isLoop = computed(() => {
  if (isDeveloppementVariant.value) {
    return false;
  }
  if (
    props.caseDepart &&
    (!props.caseArrivee ||
      props.caseDepart.toLowerCase() === props.caseArrivee.toLowerCase())
  ) {
    return true;
  }
  return false;
});

const initLoopTracker = () => {
  if (isLoop.value && props.caseDepart) {
    const oppSquare =
      extractOpponentPieceSquare(props.fenDepart, props.couleurJoueur) || 'd5';
    loopTracker.value = new LoopTracker(oppSquare, props.caseDepart);
  } else {
    loopTracker.value = null;
  }
};

const targetGreenSquare = computed(() => {
  if (props.caseArrivee) {
    return props.caseArrivee;
  }
  const greenShape = props.shapes?.find(
    (s) =>
      (s.brush === 'green' || s.brush === 'g') &&
      (!s.dest || s.dest.toLowerCase() === s.orig.toLowerCase())
  );
  return greenShape?.orig;
});

const resolvedDeveloppementTarget = computed(() => {
  if (!isDeveloppementVariant.value) {
    return props.caseArrivee;
  }
  return extractDeveloppementTargetSquare(
    props.shapes || [],
    props.caseDepart,
    props.caseArrivee
  );
});

const isArrowShape = (s: DrawShape): boolean =>
  Boolean(s.dest && s.dest.toLowerCase() !== s.orig.toLowerCase());

const isRedShape = (s: DrawShape): boolean =>
  s.brush === 'red' || s.brush === 'r';

const effectiveShapes = computed<DrawShape[]>(() => {
  if (props.isSolved) {
    return props.shapes || [];
  }
  if (isDeveloppementVariant.value) {
    const targetLower = resolvedDeveloppementTarget.value?.toLowerCase();
    return (props.shapes || []).filter((s) => {
      // Masquer toutes les flèches
      if (isArrowShape(s)) {
        return false;
      }
      // Masquer les cercles rouges (non utilisés comme cases piégées en développement, révélés à la résolution)
      if (isRedShape(s)) {
        return false;
      }
      // Masquer les cercles verts de destination
      if (s.brush === 'green' || s.brush === 'g') {
        return false;
      }
      // Masquer le cercle bleu cible (format alternatif sans cercle vert)
      if (
        (s.brush === 'blue' || s.brush === 'b') &&
        targetLower &&
        s.orig.toLowerCase() === targetLower
      ) {
        return false;
      }
      return true;
    });
  }
  if (props.variante === 'stealth') {
    // Ne pas afficher les flèches ni les cercles rouges lors de l'affichage initial
    return (props.shapes || []).filter(
      (s) => !isArrowShape(s) && !isRedShape(s)
    );
  }
  if (props.variante === 'standard') {
    // Ne pas afficher les flèches lors de l'affichage initial
    return (props.shapes || []).filter((s) => !isArrowShape(s));
  }
  return props.shapes || [];
});

const effectiveFen = computed(() => {
  if (props.isSolved) {
    return props.fenDepart;
  }
  if (isTracesVariant.value) {
    return '8/8/8/8/8/8/8/8 w - - 0 1';
  }
  if ((props.variante === 'standard' || props.variante === 'stealth') && !isLoop.value) {
    if (targetGreenSquare.value) {
      return removePieceFromSquareInFen(props.fenDepart, targetGreenSquare.value);
    }
  }
  return props.fenDepart;
});

const expectedPieceRole = computed(() => {
  if (props.pieceAttendue) {
    return props.pieceAttendue.toLowerCase();
  }
  return extractPieceTypeFromFen(props.fenDepart);
});

const resetPosition = () => {
  selectedPieceRole.value = null;
  currentFen.value = effectiveFen.value;
  if (loopTracker.value) {
    loopTracker.value.reset();
  }
  if (!boardApi.value) return;
  if (typeof boardApi.value.setPosition === 'function') {
    boardApi.value.setPosition(effectiveFen.value);
  }
  if (effectiveShapes.value && effectiveShapes.value.length > 0 && typeof boardApi.value.setShapes === 'function') {
    boardApi.value.setShapes(effectiveShapes.value);
  }
};

const onBoardCreated = (api: any) => {
  boardApi.value = api;
  if (api && typeof api.setSoloMode === 'function') {
    api.setSoloMode(true);
  }
  if (api && typeof api.setPreserveShapesOnPositionChange === 'function') {
    api.setPreserveShapesOnPositionChange(true);
  }
  if (effectiveShapes.value && effectiveShapes.value.length > 0 && api && typeof api.setShapes === 'function') {
    api.setShapes(effectiveShapes.value);
  }
};

watch(
  () => effectiveShapes.value,
  (newShapes) => {
    if (boardApi.value && newShapes && typeof boardApi.value.setShapes === 'function') {
      boardApi.value.setShapes(newShapes);
    }
  },
  { deep: true }
);

watch(
  effectiveFen,
  (newFen) => {
    currentFen.value = newFen;
  },
  { immediate: true }
);

watch(
  () => [
    props.fenDepart,
    props.couleurJoueur,
    props.variante,
    props.caseDepart,
    props.caseArrivee,
    props.isSolved,
  ],
  () => {
    initLoopTracker();
    boardKey.value++;
  },
  { immediate: true }
);

const handleSelectTracesPiece = (role: string) => {
  if (props.isSolved) return;
  selectedPieceRole.value = role;

  const expected = expectedPieceRole.value;
  if (expected && role.toLowerCase() === expected.toLowerCase()) {
    const pieceName = getPieceRoleLabel(role);
    emit('feedback', {
      type: 'success',
      message: `Bravo ! C'est bien la ${pieceName} qui a laissé ces traces.`,
    });
    emit('solved');
    emit('success');
  } else {
    emit('feedback', {
      type: 'danger',
      message: "Ce n'est pas cette pièce qui a laissé ces traces ! Observe bien le déplacement.",
    });
  }
};

const handleMove = (move: Move) => {
  if (!boardApi.value || isTracesVariant.value) return;

  const variant = getParcoursVariant(props.variante);
  const result = variant.validateMove({
    from: move.from as Key,
    to: move.to as Key,
    fenDepart: props.fenDepart,
    fenBeforeMove: currentFen.value || effectiveFen.value,
    couleurJoueur: props.couleurJoueur,
    caseDepart: props.caseDepart || '',
    caseArrivee:
      (isDeveloppementVariant.value
        ? resolvedDeveloppementTarget.value
        : props.caseArrivee) || '',
    shapes: props.shapes || [],
    boardApi: boardApi.value,
    isLoop: isLoop.value,
    loopTracker: loopTracker.value,
  });

  if (!result.valid) {
    emit('feedback', {
      type: 'danger',
      message: result.errorMessage || 'Case non autorisée !',
    });
    // Rétablir la position de départ
    setTimeout(() => {
      resetPosition();
    }, 400);
    return;
  }

  if (result.isFinished) {
    emit('feedback', {
      type: 'success',
      message: result.successMessage || 'Parkour réussi !',
    });
    emit('solved');
    emit('success');
    return;
  }

  // Coup valide intermédiaire : mettre à jour la position courante connue
  if (typeof boardApi.value.getFen === 'function') {
    currentFen.value = boardApi.value.getFen() || currentFen.value;
  }
  emit('feedback', null);
};

defineExpose({
  resetPosition,
});
</script>
