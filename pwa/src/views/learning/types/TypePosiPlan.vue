<template>
  <div class="exercise-stage">
    <div class="etape-container">
      <!-- 1. ÉTAPE DE CHOIX INITIAL (3 Branches : 1 Principale + 2 Variantes à jouer sur l'échiquier) -->
      <div v-if="currentMode === 'initial_choice'" class="exercise-viewer-layout animate-fade-in">
        <div class="chessboard-container">
          <Chessboard
            :key="`posi-initial-${parsedData.initialFen}`"
            mode="game"
            :fen="parsedData.initialFen"
            :shapes="parsedData.initialShapes"
            :orientation="parsedData.orientation"
            :player-color="parsedData.orientation"
            :view-only="isInitialChoiceSolved"
            @board-created="onInitialBoardCreated"
            @move="handleInitialMove"
          />
        </div>
      </div>

      <!-- 2. MODE EXPLORATION D'UNE VARIANTE ALTERNATIVE -->
      <div v-else-if="currentMode === 'variant_view'" class="stage-pgn-wrapper pgn-layout pgn-layout--with-comments animate-fade-in">
        <div class="pgn-board-column">
          <div class="chessboard-container">
            <Chessboard
              :key="`posi-variant-${activeVariant?.san}`"
              mode="game"
              :fen="activeVariantFen"
              :last-move="activeVariantLastMove"
              :shapes="activeVariantShapes"
              :orientation="parsedData.orientation"
              :player-color="parsedData.orientation"
              :view-only="true"
              @board-created="onVariantBoardCreated"
            />
          </div>

          <!-- Contrôles de Navigation de la Variante -->
          <div class="navigation-controls">
            <ion-button
              fill="outline"
              color="primary"
              class="nav-btn"
              :disabled="currentVariantMoveIndex < 0"
              @click="viewVariantStart"
              title="Début"
            >
              <ion-icon slot="icon-only" :icon="playBackOutline" />
            </ion-button>
            <ion-button
              fill="outline"
              color="primary"
              class="nav-btn"
              :disabled="currentVariantMoveIndex < 0"
              @click="viewVariantPrevious"
              title="Précédent"
            >
              <ion-icon slot="icon-only" :icon="chevronBackOutline" />
            </ion-button>
            <ion-button
              fill="outline"
              color="primary"
              class="nav-btn"
              :disabled="isVariantAtEnd"
              @click="viewVariantNext"
              title="Suivant"
            >
              <ion-icon slot="icon-only" :icon="chevronForwardOutline" />
            </ion-button>
          </div>
        </div>

        <div class="pgn-comment-panel">
          <!-- Bandeau d'indication de la variante -->
          <div class="variant-indicator-bar">
            <span class="variant-title">
              Variante alternative : <strong>{{ activeVariant?.label }}</strong>
            </span>
            <ion-button
              size="small"
              color="warning"
              fill="solid"
              class="return-btn"
              @click="retournerAuChoixInitial"
            >
              <ion-icon slot="start" :icon="arrowBackOutline" />
              Choix initial
            </ion-button>
          </div>

          <!-- Commentaire du Coup Courant de la Variante -->
          <div ref="variantCommentContainerEl" class="comment-container" :class="{ 'comment-empty': !activeVariantComment }">
            <p class="comment-text">
              {{ activeVariantComment ? '💬 ' + activeVariantComment : '' }}
            </p>
          </div>

          <!-- Bouton retour bien visible en fin de variante -->
          <div v-if="isVariantAtEnd" class="variant-finish-action animate-fade-in">
            <ion-button
              expand="block"
              color="primary"
              @click="retournerAuChoixInitial"
            >
              <ion-icon slot="start" :icon="arrowBackOutline" />
              Retourner au choix initial
            </ion-button>
          </div>
        </div>
      </div>

      <!-- 3. DÉROULEMENT DE LA BRANCHE PRINCIPALE (PGN ou QCM) -->
      <div v-else-if="currentMode === 'main_branch'" class="main-branch-wrapper animate-fade-in">
        <!-- 3.A. Sous-étape PGN (visionnage des coups) -->
        <div v-if="currentMainStage?.type === 'pgn'" class="stage-pgn-wrapper pgn-layout pgn-layout--with-comments">
          <div class="pgn-board-column">
            <div class="chessboard-container">
              <Chessboard
                :key="`main-pgn-${mainBranchStageIndex}`"
                mode="game"
                :fen="activeMainPgnFen"
                :last-move="activeMainPgnLastMove"
                :orientation="currentMainStage.orientation"
                :player-color="currentMainStage.orientation"
                :shapes="activeMainPgnShapes"
                :view-only="true"
                @board-created="onMainPgnBoardCreated"
              />
            </div>

            <div class="navigation-controls">
              <ion-button
                fill="outline"
                color="primary"
                class="nav-btn"
                :disabled="currentMainPgnMoveIndex < 0"
                @click="viewMainPgnStart"
                title="Début"
              >
                <ion-icon slot="icon-only" :icon="playBackOutline" />
              </ion-button>
              <ion-button
                fill="outline"
                color="primary"
                class="nav-btn"
                :disabled="currentMainPgnMoveIndex < 0"
                @click="viewMainPgnPrevious"
                title="Précédent"
              >
                <ion-icon slot="icon-only" :icon="chevronBackOutline" />
              </ion-button>
              <ion-button
                fill="outline"
                color="primary"
                class="nav-btn"
                :disabled="isMainPgnAtEnd"
                @click="viewMainPgnNext"
                title="Suivant"
              >
                <ion-icon slot="icon-only" :icon="chevronForwardOutline" />
              </ion-button>
            </div>
          </div>

          <div class="pgn-comment-panel">
            <div ref="mainCommentContainerEl" class="comment-container" :class="{ 'comment-empty': !activeMainPgnComment }">
              <p class="comment-text">
                {{ activeMainPgnComment ? '💬 ' + activeMainPgnComment : '' }}
              </p>
            </div>
          </div>
        </div>

        <!-- 3.B. Sous-étape QCM (coup à jouer directement sur l'échiquier) -->
        <div v-else-if="currentMainStage?.type === 'qcm'" class="exercise-viewer-layout">
          <div class="chessboard-container">
            <Chessboard
              :key="`main-qcm-${mainBranchStageIndex}`"
              mode="game"
              :fen="activeMainQcmFen || currentMainStage.fen"
              :last-move="activeMainQcmLastMove"
              :shapes="currentMainStage.shapes"
              :orientation="currentMainStage.orientation"
              :player-color="currentMainStage.orientation"
              :view-only="isMainQcmSolved"
              @board-created="onMainQcmBoardCreated"
              @move="handleMainQcmMove"
            />
          </div>
        </div>
      </div>

      <!-- Footer Unique de Navigation SeriesCardFooter -->
      <SeriesCardFooter
        :currentCard="footerCurrentCard"
        :totalCards="footerTotalCards"
        :isSolved="isFooterSolved"
        :feedback="footerFeedback"
        :pendingHint="footerPendingHint"
        badgePrefix="Étape"
        nextText="Étape suivante"
        finishText="Terminer l'exercice"
        @next="passerEtapeSuivante"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import {
  IonButton,
  IonIcon,
} from '@ionic/vue';
import {
  playBackOutline,
  chevronBackOutline,
  chevronForwardOutline,
  arrowBackOutline,
} from 'ionicons/icons';
import { Chessboard } from '@/components/shared/Chessboard';
import type { BoardCore, DrawShape, Key, Move } from 'eg-chessboard';
import { useExerciseHeader } from '@/composables/learning/useExerciseHeader';
import SeriesCardFooter, { type CardFeedback } from '@/components/learning/SeriesCardFooter.vue';
import {
  parsePosiPlanPgn,
  type PosiPlanData,
  type PosiPlanVariantChoice,
  type PosiPlanQcmChoice,
  type PosiPlanPgnStage,
  type PosiPlanQcmStage,
  type PosiPlanStage,
} from '@/utils/parsers/posiPlanParser';
import type { ExerciseType5Config } from '@/types/roi';

const props = defineProps<{
  config: ExerciseType5Config;
  id: number;
}>();

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const normalizedConfig = computed<Record<string, any>>(() => {
  let cfg: any = props.config;
  if (typeof cfg === 'string') {
    try {
      cfg = JSON.parse(cfg);
    } catch (e) {
      console.warn('Erreur JSON parse props.config:', e);
    }
  }
  if (cfg && typeof cfg.raw_json === 'string') {
    try {
      cfg = { ...cfg, ...JSON.parse(cfg.raw_json) };
    } catch (e) {
      console.warn('Erreur JSON parse raw_json:', e);
    }
  }
  if (cfg && typeof cfg.config === 'string') {
    try {
      cfg = { ...cfg, ...JSON.parse(cfg.config) };
    } catch (e) {
      // ignore
    }
  }
  if (cfg && typeof cfg.config === 'object' && cfg.config !== null) {
    cfg = { ...cfg, ...cfg.config };
  }
  return (cfg && typeof cfg === 'object') ? cfg : {};
});

const exerciseHeader = useExerciseHeader();

const rawPgn = computed<string>(() => {
  const cfg = normalizedConfig.value;
  if (cfg.pgn && typeof cfg.pgn === 'string') {
    return cfg.pgn;
  }
  if (cfg.pgn_data && typeof cfg.pgn_data === 'string') {
    return cfg.pgn_data;
  }
  return '';
});

// Analyse du PGN Posi'Plan
const parsedData = computed<PosiPlanData>(() => {
  const cfg = normalizedConfig.value;
  if (rawPgn.value) {
    const parsed = parsePosiPlanPgn(rawPgn.value, cfg.consigne);
    if (
      parsed.initialShapes.length === 0 &&
      Array.isArray(cfg.shapes) &&
      cfg.shapes.length > 0
    ) {
      return {
        ...parsed,
        initialShapes: cfg.shapes,
      };
    }
    return parsed;
  }

  // Rétrocompatibilité avec l'ancien format multi-étapes FEN
  if (cfg.etapes && Array.isArray(cfg.etapes) && cfg.etapes.length > 0) {
    const defaultFen = cfg.fen_depart || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const firstEtape = cfg.etapes[0];
    const choices: PosiPlanVariantChoice[] = (firstEtape.choix || []).map((c: any, idx: number) => ({
      san: c.san || '',
      label: c.texte || c.san || `Choix ${idx + 1}`,
      isMain: idx === (firstEtape.bonne_reponse ?? 0),
      explanation: c.explication || '',
      variantMoves: [],
    }));

    const stages: PosiPlanStage[] = [];
    for (let i = 1; i < cfg.etapes.length; i++) {
      const etp = cfg.etapes[i];
      const qChoices: PosiPlanQcmChoice[] = (etp.choix || []).map((c: any, idx: number) => ({
        san: c.san || '',
        label: c.texte || c.san || `Choix ${idx + 1}`,
        isCorrect: idx === (etp.bonne_reponse ?? 0),
        explanation: c.explication || '',
      }));
      stages.push({
        type: 'qcm',
        fen: defaultFen,
        orientation: cfg.couleur_joueur || 'white',
        shapes: cfg.shapes || [],
        question: etp.question || 'Trouve le meilleur coup',
        choices: qChoices,
      });
    }

    return {
      initialFen: defaultFen,
      orientation: cfg.couleur_joueur || 'white',
      initialShapes: cfg.shapes || [],
      initialComment: '',
      initialChoices: choices,
      mainBranchStages: stages,
    };
  }

  return {
    initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    orientation: 'white',
    initialShapes: [],
    initialComment: '',
    initialChoices: [],
    mainBranchStages: [],
  };
});

// Navigation & États
type ModeType = 'initial_choice' | 'variant_view' | 'main_branch';
const currentMode = ref<ModeType>('initial_choice');

const normalizeSanForMatch = (san?: string): string =>
  (san || '').replace(/[+#x=!?]/g, '').trim();

const findMatchingChoiceBySan = <T extends { san?: string }>(
  choices: T[],
  moveSan?: string
): T | undefined => {
  const playedSanRaw = (moveSan || '').replace(/[+#!?]/g, '').trim();
  const playedSanClean = normalizeSanForMatch(moveSan);

  return (
    choices.find((c) => {
      const choiceSanRaw = (c.san || '').replace(/[+#!?]/g, '').trim();
      return Boolean(playedSanRaw && choiceSanRaw && choiceSanRaw === playedSanRaw);
    }) ||
    choices.find((c) => {
      const choiceSanClean = normalizeSanForMatch(c.san);
      return Boolean(playedSanClean && choiceSanClean && choiceSanClean === playedSanClean);
    })
  );
};

// ==========================================
// 1. ÉTAT DU CHOIX INITIAL
// ==========================================
const initialBoardApi = ref<BoardCore | null>(null);
const initialChoicesList = computed(() => parsedData.value.initialChoices);
const isInitialChoiceSolved = ref(false);
const initialFeedback = ref<CardFeedback | null>(null);

const onInitialBoardCreated = (api: BoardCore) => {
  initialBoardApi.value = api;
  if (typeof (api as BoardCore & { setPreserveShapesOnPositionChange?: (v: boolean) => void }).setPreserveShapesOnPositionChange === 'function') {
    (api as BoardCore & { setPreserveShapesOnPositionChange: (v: boolean) => void }).setPreserveShapesOnPositionChange(true);
  }
  if (parsedData.value.initialFen) {
    api.setPosition(parsedData.value.initialFen);
    api.setShapes(parsedData.value.initialShapes || []);
    if (typeof api.redraw === 'function') {
      api.redraw(true);
    }
  }
};

const resetInitialBoardPosition = () => {
  if (
    currentMode.value !== 'initial_choice' ||
    isInitialChoiceSolved.value ||
    !initialBoardApi.value
  ) {
    return;
  }
  initialBoardApi.value.setPosition(parsedData.value.initialFen);
  initialBoardApi.value.setShapes(parsedData.value.initialShapes || []);
  if (typeof initialBoardApi.value.redraw === 'function') {
    initialBoardApi.value.redraw(true);
  }
};

const selectionnerChoixInitial = (choix: PosiPlanVariantChoice) => {
  if (choix.isMain) {
    // Bon plan initial sélectionné
    isInitialChoiceSolved.value = true;
    initialFeedback.value = {
      type: 'success',
      message: choix.explanation || 'Bravo ! C\'est le meilleur plan.',
    };
  } else {
    // Variante alternative sélectionnée -> bascule en mode exploration
    activeVariant.value = choix;
    currentVariantMoveIndex.value = 0;
    currentMode.value = 'variant_view';
    nextTick(() => {
      syncVariantBoardPosition();
    });
  }
};

const handleInitialMove = (move: Move) => {
  if (isInitialChoiceSolved.value || currentMode.value !== 'initial_choice') return;

  const matchedChoix = findMatchingChoiceBySan(initialChoicesList.value, move.san);
  if (matchedChoix) {
    selectionnerChoixInitial(matchedChoix);
  } else {
    initialFeedback.value = {
      type: 'warning',
      message: 'Ce coup ne fait pas partie des plans envisagés. Réessaie !',
    };
    setTimeout(() => {
      resetInitialBoardPosition();
    }, 800);
  }
};

// ==========================================
// 2. ÉTAT D'EXPLORATION DE LA VARIANTE
// ==========================================
const variantBoardApi = ref<BoardCore | null>(null);
const activeVariant = ref<PosiPlanVariantChoice | null>(null);
const currentVariantMoveIndex = ref(0);
const variantCommentContainerEl = ref<HTMLElement | null>(null);

const activeVariantFen = computed<string>(() => {
  if (!activeVariant.value || !activeVariant.value.variantMoves) {
    return parsedData.value.initialFen;
  }
  if (currentVariantMoveIndex.value < 0 || !activeVariant.value.variantMoves[currentVariantMoveIndex.value]) {
    return parsedData.value.initialFen;
  }
  return activeVariant.value.variantMoves[currentVariantMoveIndex.value].fenAfter;
});

const activeVariantLastMove = computed<Key[] | undefined>(() => {
  if (!activeVariant.value?.variantMoves || currentVariantMoveIndex.value < 0) {
    return undefined;
  }
  return activeVariant.value.variantMoves[currentVariantMoveIndex.value]?.lastMove;
});

const activeVariantShapes = computed<DrawShape[]>(() => {
  if (!activeVariant.value || !activeVariant.value.variantMoves) {
    return [];
  }
  if (currentVariantMoveIndex.value < 0) {
    return activeVariant.value.startingShapes || [];
  }
  const move = activeVariant.value.variantMoves[currentVariantMoveIndex.value];
  return move?.shapes || [];
});

const activeVariantComment = computed<string>(() => {
  if (!activeVariant.value || !activeVariant.value.variantMoves) {
    return '';
  }
  if (currentVariantMoveIndex.value < 0) {
    return activeVariant.value.explanation || '';
  }
  const move = activeVariant.value.variantMoves[currentVariantMoveIndex.value];
  return move?.comment || activeVariant.value.explanation || '';
});

const isVariantAtEnd = computed<boolean>(() => {
  if (!activeVariant.value || !activeVariant.value.variantMoves) {
    return true;
  }
  return currentVariantMoveIndex.value >= activeVariant.value.variantMoves.length - 1;
});

const syncVariantBoardPosition = () => {
  if (!variantBoardApi.value) return;
  variantBoardApi.value.setPosition(activeVariantFen.value, activeVariantLastMove.value);
  variantBoardApi.value.setShapes(activeVariantShapes.value);
  if (typeof variantBoardApi.value.redraw === 'function') {
    variantBoardApi.value.redraw(true);
  }
};

const onVariantBoardCreated = (api: BoardCore) => {
  variantBoardApi.value = api;
  syncVariantBoardPosition();
};

const viewVariantStart = () => {
  currentVariantMoveIndex.value = 0;
  syncVariantBoardPosition();
};

const viewVariantPrevious = () => {
  if (currentVariantMoveIndex.value > 0) {
    currentVariantMoveIndex.value--;
    syncVariantBoardPosition();
  }
};

const viewVariantNext = () => {
  if (!activeVariant.value?.variantMoves) return;
  if (currentVariantMoveIndex.value < activeVariant.value.variantMoves.length - 1) {
    currentVariantMoveIndex.value++;
    syncVariantBoardPosition();
  }
};

const retournerAuChoixInitial = () => {
  currentMode.value = 'initial_choice';
  activeVariant.value = null;
  initialFeedback.value = null;
  nextTick(() => {
    resetInitialBoardPosition();
  });
};

// ==========================================
// 3. ÉTAT DE LA BRANCHE PRINCIPALE
// ==========================================
const mainBranchStageIndex = ref(0);
const mainBranchFeedback = ref<CardFeedback | null>(null);

const currentMainStage = computed<PosiPlanStage | null>(() => {
  return parsedData.value.mainBranchStages[mainBranchStageIndex.value] || null;
});

// 3.A. PGN Main Stage
const mainPgnBoardApi = ref<BoardCore | null>(null);
const currentMainPgnMoveIndex = ref(-1);
const isMainPgnCompleted = ref(false);
const mainCommentContainerEl = ref<HTMLElement | null>(null);

const isMainPgnAtEnd = computed<boolean>(() => {
  const stage = currentMainStage.value as PosiPlanPgnStage;
  if (!stage || stage.type !== 'pgn' || !stage.moves) {
    return true;
  }
  return currentMainPgnMoveIndex.value >= stage.moves.length - 1;
});

const activeMainPgnFen = computed<string>(() => {
  const stage = currentMainStage.value as PosiPlanPgnStage;
  if (!stage || stage.type !== 'pgn') {
    return parsedData.value.initialFen;
  }
  if (currentMainPgnMoveIndex.value < 0 || !stage.moves[currentMainPgnMoveIndex.value]) {
    return stage.fenDepart;
  }
  return stage.moves[currentMainPgnMoveIndex.value].fenAfter;
});

const activeMainPgnLastMove = computed<Key[] | undefined>(() => {
  const stage = currentMainStage.value as PosiPlanPgnStage;
  if (!stage || stage.type !== 'pgn') {
    return undefined;
  }
  if (currentMainPgnMoveIndex.value < 0) {
    return stage.startingLastMove;
  }
  return stage.moves[currentMainPgnMoveIndex.value]?.lastMove;
});

const activeMainPgnShapes = computed<DrawShape[]>(() => {
  const stage = currentMainStage.value as PosiPlanPgnStage;
  if (!stage || stage.type !== 'pgn') {
    return [];
  }
  if (currentMainPgnMoveIndex.value < 0) {
    return stage.startingShapes || [];
  }
  const move = stage.moves[currentMainPgnMoveIndex.value];
  return move?.shapes || [];
});

const activeMainPgnComment = computed<string>(() => {
  const stage = currentMainStage.value as PosiPlanPgnStage;
  if (!stage || stage.type !== 'pgn') {
    return '';
  }
  if (currentMainPgnMoveIndex.value < 0) {
    return stage.startingComment || '';
  }
  const move = stage.moves[currentMainPgnMoveIndex.value];
  return move?.comment || '';
});

const syncMainPgnBoardPosition = () => {
  if (!mainPgnBoardApi.value) return;
  mainPgnBoardApi.value.setPosition(activeMainPgnFen.value, activeMainPgnLastMove.value);
  mainPgnBoardApi.value.setShapes(activeMainPgnShapes.value);
  if (typeof mainPgnBoardApi.value.redraw === 'function') {
    mainPgnBoardApi.value.redraw(true);
  }
};

const onMainPgnBoardCreated = (api: BoardCore) => {
  mainPgnBoardApi.value = api;
  syncMainPgnBoardPosition();
};

const viewMainPgnStart = () => {
  currentMainPgnMoveIndex.value = -1;
  syncMainPgnBoardPosition();
};

const viewMainPgnPrevious = () => {
  if (currentMainPgnMoveIndex.value > -1) {
    currentMainPgnMoveIndex.value--;
    syncMainPgnBoardPosition();
  }
};

const viewMainPgnNext = () => {
  const stage = currentMainStage.value as PosiPlanPgnStage;
  if (!stage || stage.type !== 'pgn' || !stage.moves) return;

  if (currentMainPgnMoveIndex.value < stage.moves.length - 1) {
    currentMainPgnMoveIndex.value++;
    syncMainPgnBoardPosition();
    if (currentMainPgnMoveIndex.value === stage.moves.length - 1) {
      isMainPgnCompleted.value = true;
    }
  }
};

// 3.B. QCM Main Stage
const mainQcmBoardApi = ref<BoardCore | null>(null);
const isMainQcmSolved = ref(false);
const activeMainQcmFen = ref('');

const activeMainQcmLastMove = computed<Key[] | undefined>(() => {
  const stage = currentMainStage.value as PosiPlanQcmStage;
  if (!stage || stage.type !== 'qcm') {
    return undefined;
  }
  return stage.lastMove;
});

const onMainQcmBoardCreated = (api: BoardCore) => {
  mainQcmBoardApi.value = api;
  if (typeof (api as BoardCore & { setPreserveShapesOnPositionChange?: (v: boolean) => void }).setPreserveShapesOnPositionChange === 'function') {
    (api as BoardCore & { setPreserveShapesOnPositionChange: (v: boolean) => void }).setPreserveShapesOnPositionChange(true);
  }
  const stage = currentMainStage.value as PosiPlanQcmStage;
  if (stage && stage.type === 'qcm') {
    api.setPosition(stage.fen, stage.lastMove);
    api.setShapes(stage.shapes || []);
    if (typeof api.redraw === 'function') {
      api.redraw(true);
    }
  }
};

const resetMainQcmBoardPosition = (stage: PosiPlanQcmStage, stageIndex: number) => {
  if (
    mainBranchStageIndex.value !== stageIndex ||
    isMainQcmSolved.value ||
    !mainQcmBoardApi.value
  ) {
    return;
  }
  mainQcmBoardApi.value.setPosition(stage.fen, stage.lastMove);
  mainQcmBoardApi.value.setShapes(stage.shapes || []);
  if (typeof mainQcmBoardApi.value.redraw === 'function') {
    mainQcmBoardApi.value.redraw(true);
  }
};

const validerChoixMainQcm = (choix: PosiPlanQcmChoice, stage: PosiPlanQcmStage, stageIndex: number) => {
  if (isMainQcmSolved.value) return;

  if (choix.isCorrect) {
    isMainQcmSolved.value = true;
    mainBranchFeedback.value = {
      type: 'success',
      message: choix.explanation || 'Bravo ! C\'est le meilleur coup.',
    };
  } else {
    mainBranchFeedback.value = {
      type: 'danger',
      message: choix.explanation || 'Ce n\'est pas le bon coup ! Réessaie.',
    };
    setTimeout(() => {
      resetMainQcmBoardPosition(stage, stageIndex);
    }, 1200);
  }
};

const handleMainQcmMove = (move: Move) => {
  if (isMainQcmSolved.value) return;
  const stage = currentMainStage.value;
  if (!stage || stage.type !== 'qcm') return;

  const stageIndex = mainBranchStageIndex.value;
  const matchedChoix = findMatchingChoiceBySan(stage.choices, move.san);

  if (matchedChoix) {
    validerChoixMainQcm(matchedChoix, stage, stageIndex);
  } else {
    mainBranchFeedback.value = {
      type: 'warning',
      message: 'Ce coup ne fait pas partie des coups envisagés. Réessaie !',
    };
    setTimeout(() => {
      resetMainQcmBoardPosition(stage, stageIndex);
    }, 800);
  }
};

const resetMainStageState = (stage?: PosiPlanStage | null) => {
  const current = stage || currentMainStage.value;
  if (!current) return;

  mainBranchFeedback.value = null;
  if (current.type === 'pgn') {
    currentMainPgnMoveIndex.value = -1;
    isMainPgnCompleted.value = !current.moves || current.moves.length === 0;
  } else if (current.type === 'qcm') {
    isMainQcmSolved.value = false;
    activeMainQcmFen.value = current.fen;
  }
};

watch(mainBranchStageIndex, () => {
  resetMainStageState();
  nextTick(() => {
    if (currentMainStage.value?.type === 'pgn') {
      syncMainPgnBoardPosition();
    } else if (currentMainStage.value?.type === 'qcm' && mainQcmBoardApi.value) {
      mainQcmBoardApi.value.setPosition(currentMainStage.value.fen, currentMainStage.value.lastMove);
      mainQcmBoardApi.value.setShapes(currentMainStage.value.shapes || []);
      if (typeof mainQcmBoardApi.value.redraw === 'function') {
        mainQcmBoardApi.value.redraw(true);
      }
    }
  });
});

// ==========================================
// 4. SYNCHRONISATION CONTENT HEADER & SERIES CARD FOOTER
// ==========================================
const totalMainStages = computed(() => parsedData.value.mainBranchStages.length);
const footerTotalCards = computed(() => 1 + totalMainStages.value);

const footerCurrentCard = computed<number>(() => {
  if (currentMode.value === 'initial_choice' || currentMode.value === 'variant_view') {
    return 1;
  }
  return mainBranchStageIndex.value + 2;
});

const stepBadgeText = computed<string>(() => {
  if (currentMode.value === 'variant_view') {
    return 'Variante';
  }
  return `Étape ${footerCurrentCard.value} / ${footerTotalCards.value}`;
});

const consigneActuelle = computed<string>(() => {
  if (currentMode.value === 'variant_view') {
    return activeVariant.value?.label ? `Variante alternative : ${activeVariant.value.label}` : 'Variante alternative';
  }
  if (currentMode.value === 'main_branch') {
    if (currentMainStage.value?.type === 'qcm') {
      return currentMainStage.value.question || 'Trouve le coup suivant';
    }
    return 'Visionne les coups pour continuer le plan.';
  }
  return props.config?.consigne || 'Évalue la position et choisis le meilleur plan.';
});

watch(
  [consigneActuelle, stepBadgeText],
  ([consigne, badge]) => {
    exerciseHeader?.setHeaderState({
      consigne,
      stepBadgeText: badge,
    });
  },
  { immediate: true }
);

const isFooterSolved = computed<boolean>(() => {
  if (currentMode.value === 'initial_choice') {
    return isInitialChoiceSolved.value;
  }
  if (currentMode.value === 'variant_view') {
    return false;
  }
  if (currentMode.value === 'main_branch') {
    if (currentMainStage.value?.type === 'pgn') {
      return isMainPgnCompleted.value;
    }
    if (currentMainStage.value?.type === 'qcm') {
      return isMainQcmSolved.value;
    }
  }
  return false;
});

const footerFeedback = computed<CardFeedback | null>(() => {
  if (currentMode.value === 'initial_choice') {
    return initialFeedback.value;
  }
  if (currentMode.value === 'variant_view') {
    return null;
  }
  return mainBranchFeedback.value;
});

const footerPendingHint = computed<string>(() => {
  if (currentMode.value === 'initial_choice') {
    return 'Trouve le bon plan pour continuer';
  }
  if (currentMode.value === 'variant_view') {
    return 'Explore la variante ou retourne au choix initial';
  }
  if (currentMode.value === 'main_branch') {
    if (currentMainStage.value?.type === 'qcm') {
      return 'Trouve le meilleur coup pour continuer';
    }
    return 'Visionne tous les coups pour continuer';
  }
  return '';
});

// Émission du succès si l'exercice complet est terminé
watch(
  () => isFooterSolved.value,
  (solved) => {
    if (
      solved &&
      currentMode.value === 'main_branch' &&
      mainBranchStageIndex.value >= totalMainStages.value - 1
    ) {
      emit('success');
    }
  },
  { immediate: true }
);

const passerEtapeSuivante = () => {
  if (currentMode.value === 'initial_choice') {
    if (totalMainStages.value > 0) {
      currentMode.value = 'main_branch';
      mainBranchStageIndex.value = 0;
      resetMainStageState(parsedData.value.mainBranchStages[0]);
    } else {
      emit('success');
    }
  } else if (currentMode.value === 'main_branch') {
    if (mainBranchStageIndex.value < totalMainStages.value - 1) {
      mainBranchStageIndex.value++;
    } else {
      emit('success');
    }
  }
};
</script>
