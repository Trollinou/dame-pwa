<template>
  <div class="cap-ou-pas-cap-viewer-wrapper">
    <!-- Échiquier -->
    <div class="chessboard-panel">
      <div class="chessboard-container">
        <Chessboard
          :key="`cap-${indexCourant}-${currentPgnData.fen}-${setupPhase}-${clicPhase}`"
          :fen="fenAffichee"
          :shapes="shapesAffichees"
          :orientation="couleurJoueur"
          :player-color="couleurJoueur"
          :view-only="isBoardViewOnly"
          :highlight-last-move="true"
          @board-created="onBoardCreated"
          @move="verifierCoup"
          @square-click="onSquareClick"
        />
      </div>
    </div>

    <!-- Zone d'interaction sous l'échiquier -->
    <div class="interaction-card animate-fade-in">
      <!-- Variante 1 : QCM Multiple (liste de propositions avec options de choix) -->
      <div v-if="resolvedVariante === 'qcm_multiple'" class="qcm-multiple-panel">
        <template v-if="isCardSolved && positionExplanation">
          <LearningFeedbackCallout
            type="success"
            title="Explication"
            :text="positionExplanation"
          />
        </template>
        <template v-else>
          <div
            v-for="(prop, pIdx) in propositionsListe"
            :key="pIdx"
            class="proposition-row"
          >
            <div class="proposition-text">{{ prop }}</div>
            <div class="neutral-toggle">
              <button
                v-for="(opt, optIdx) in optionsReponseListe"
                :key="optIdx"
                type="button"
                class="toggle-btn"
                :class="getOptionBtnClass(opt, optIdx, multipleAnswers[pIdx])"
                :disabled="isCardSolved"
                @click="setMultipleAnswer(pIdx, opt, optIdx)"
              >
                <span v-if="opt.toUpperCase() === 'OUI' || (isStandardOuiNon && optIdx === 0)" class="toggle-icon">✓</span>
                <span v-else-if="opt.toUpperCase() === 'NON' || (isStandardOuiNon && optIdx === 1)" class="toggle-icon">✗</span>
                <span class="toggle-label">{{ opt }}</span>
              </button>
            </div>
          </div>
        </template>
      </div>

      <!-- Variante 2 : QCM Oui/Non (question commune avec boutons de choix) -->
      <div v-else-if="resolvedVariante === 'qcm_oui_non'" class="qcm-oui-non-panel">
        <template v-if="isCardSolved && positionExplanation">
          <LearningFeedbackCallout
            type="success"
            title="Explication"
            :text="positionExplanation"
          />
        </template>
        <template v-else>
          <div class="question-header">
            <span class="question-text">{{ questionTexte }}</span>
          </div>
          <div class="neutral-toggle neutral-toggle--large">
            <button
              v-for="(opt, optIdx) in optionsReponseListe"
              :key="optIdx"
              type="button"
              class="toggle-btn"
              :class="getOptionBtnClass(opt, optIdx, singleAnswer)"
              :disabled="isCardSolved"
              @click="setSingleAnswer(opt, optIdx)"
            >
              <span v-if="opt.toUpperCase() === 'OUI' || (isStandardOuiNon && optIdx === 0)" class="toggle-icon">✓</span>
              <span v-else-if="opt.toUpperCase() === 'NON' || (isStandardOuiNon && optIdx === 1)" class="toggle-icon">✗</span>
              <span class="toggle-label">{{ opt }}</span>
            </button>
          </div>
        </template>
      </div>

      <!-- Variante 3 : Move (Déplacement attendu simple ou multi-coups) -->
      <div v-else-if="resolvedVariante === 'move'" class="move-panel">
        <div v-if="isMultiMove">
          <div class="multi-move-status">
            <span class="multi-move-badge">Trouvés : {{ foundMovesSan.length }} / {{ expectedMovesSan.length }}</span>
            <span v-if="!isCardSolved" class="multi-move-instruction">Trouve tous les coups légaux possibles !</span>
            <span v-else class="multi-move-success">✓ Bravo ! Tous les coups ont été trouvés.</span>
          </div>
          <div v-if="foundMovesSan.length > 0" class="found-moves-chips">
            <span v-for="m in foundMovesSan" :key="m" class="move-chip">✓ {{ toFrenchNotation(m) }}</span>
          </div>
        </div>
        <div v-else>
          <div v-if="!isCardSolved" class="move-hint">
            <span class="move-hint-icon">♟</span>
            <span>Joue le coup attendu directement sur l'échiquier.</span>
          </div>
          <div v-else class="move-success-hint">
            <span class="move-success-icon">✓</span>
            <span>{{ exerciceCourant.move_explication || 'Coup réussi !' }}</span>
          </div>
        </div>
      </div>

      <!-- Variante 4 : Notation (Saisie de la position de chaque pièce) -->
      <div v-else-if="resolvedVariante === 'notation'" class="notation-panel">
        <div class="notation-pieces-list">
          <div
            v-for="(pieceItem, pIdx) in currentBoardPieces"
            :key="pieceItem.id"
            class="notation-piece-row"
            :class="{
              'is-valid': isNotationRowValid(pIdx) === true,
              'is-invalid': isNotationRowValid(pIdx) === false
            }"
          >
            <div class="piece-info">
              <div :class="['piece-icon-box', 'cg-board', `piece-set-${chessPreferences.pieceSet || 'cburnett'}`]">
                <piece :class="['piece', pieceItem.role, pieceItem.color]"></piece>
              </div>
              <span class="piece-label">{{ pieceItem.label }}</span>
            </div>

            <div class="notation-input-wrapper">
              <input
                type="text"
                class="notation-input"
                :value="notationInputs[pIdx] || ''"
                :disabled="isCardSolved"
                autocomplete="off"
                autocorrect="off"
                autocapitalize="off"
                spellcheck="false"
                maxlength="5"
                @input="onNotationInput(pIdx, ($event.target as HTMLInputElement).value)"
              />
              <span v-if="isNotationRowValid(pIdx) === true" class="notation-status-icon success-icon">✓</span>
              <span v-else-if="isNotationRowValid(pIdx) === false" class="notation-status-icon error-icon">✗</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Variante 5 : Clic (Sélection de cases / pièces sur l'échiquier) -->
      <div v-else-if="resolvedVariante === 'clic'" class="clic-panel">
        <div v-if="modeClic === 'materiel'" class="materiel-actions">
          <button
            type="button"
            class="action-btn action-btn--neutral"
            :disabled="isCardSolved"
            @click="verifierPasDeDifference"
          >
            ⚖️ Pas de différence de matériel
          </button>
        </div>
        <div v-if="!isCardSolved" class="clic-hint">
          <span class="clic-hint-icon">👆</span>
          <span v-if="modeClic === 'materiel'">Clique sur les pièces excédentaires pour les entourer.</span>
          <span v-else-if="modeClic === 'prises_meilleur_coup' && clicPhase === 'clic'">
            Étape 1/2 : Clique sur les pièces attaquées ({{ userSelectedSquares.size }} / {{ targetCirclesCount }} trouvée{{ targetCirclesCount > 1 ? 's' : '' }}).
          </span>
          <span v-else-if="modeClic === 'prises_meilleur_coup' && clicPhase === 'move'">Étape 2/2 : Joue maintenant la meilleure prise !</span>
          <span v-else>Clique sur les pièces ou cases cibles pour les entourer ({{ userSelectedSquares.size }} / {{ targetCirclesCount }}).</span>
        </div>
        <div v-else class="move-success-hint">
          <span class="move-success-icon">✓</span>
          <span v-if="modeClic === 'prises_meilleur_coup'">{{ exerciceCourant.move_explication || 'Bravo ! Prises identifiées et meilleur coup joué avec succès.' }}</span>
          <span v-else>Bravo ! Tu as trouvé toutes les cibles.</span>
        </div>
      </div>

      <!-- Variante 6 : Setup (Reconstitution d'échiquier) -->
      <div v-else-if="resolvedVariante === 'setup'" class="setup-panel">
        <!-- Mode Mémoire - Phase 1: Mémorisation -->
        <div v-if="modeSetup === 'memoire' && setupPhase === 'memorize'" class="setup-memorize-panel">
          <p class="setup-hint">👀 Mémorise bien la position des pièces sur l'échiquier.</p>

          <div v-if="exerciceCourant.conseil" class="learning-callout learning-callout--tip">
            <div class="learning-callout__title">💡 Conseil de l'entraîneur :</div>
            <p class="learning-callout-text">{{ exerciceCourant.conseil }}</p>
          </div>

          <button type="button" class="action-btn action-btn--primary" @click="passerEnReconstitution">
            <span>{{ hasMemorizedOnce ? 'Reprendre la reconstitution' : "J'ai mémorisé !" }}</span>
          </button>
        </div>

        <!-- Mode Mémoire (Phase 2) ou Mode Texte -->
        <div v-else class="setup-reconstruct-panel">
          <div v-if="modeSetup === 'memoire'" class="setup-top-actions">
            <button
              type="button"
              class="action-btn action-btn--peek"
              :disabled="isCardSolved"
              @click="setupPhase = 'memorize'"
            >
              👁️ Revoir la position
            </button>
          </div>

          <div v-if="modeSetup === 'texte'" class="learning-callout learning-callout--quote">
            <div class="learning-callout__title">Position à reproduire :</div>
            <p class="learning-callout-text">{{ textualPieceDescription }}</p>
          </div>

          <div v-if="modeSetup === 'texte' && exerciceCourant.conseil" class="learning-callout learning-callout--tip">
            <div class="learning-callout__title">💡 Conseil de l'entraîneur :</div>
            <p class="learning-callout-text">{{ exerciceCourant.conseil }}</p>
          </div>

          <!-- Palette des 12 pièces + Outil gomme (Grille 7 colonnes unifiée) -->
          <div :class="['setup-palette', 'cg-board', `piece-set-${chessPreferences.pieceSet || 'cburnett'}`]">
            <div class="setup-palette-grid">
              <!-- Ligne 1 : 6 pièces blanches (colonnes 1 à 6) -->
              <button
                v-for="p in palettePiecesWhite"
                :key="`white-${p.role}`"
                type="button"
                class="palette-btn"
                :class="{ 'is-selected': selectedPalettePiece?.role === p.role && selectedPalettePiece?.color === 'white' && !isEraseActive }"
                :disabled="isCardSolved"
                :aria-label="`Poser ${p.role} blanc`"
                @click="selectPalettePiece(p.role, 'white')"
              >
                <piece :class="['piece', p.role, 'white']"></piece>
              </button>

              <!-- Ligne 2 : 6 pièces noires (colonnes 1 à 6) -->
              <button
                v-for="p in palettePiecesBlack"
                :key="`black-${p.role}`"
                type="button"
                class="palette-btn"
                :class="{ 'is-selected': selectedPalettePiece?.role === p.role && selectedPalettePiece?.color === 'black' && !isEraseActive }"
                :disabled="isCardSolved"
                :aria-label="`Poser ${p.role} noir`"
                @click="selectPalettePiece(p.role, 'black')"
              >
                <piece :class="['piece', p.role, 'black']"></piece>
              </button>

              <!-- Colonne 7 : Outil gomme (s'étend sur les 2 lignes) -->
              <button
                type="button"
                class="palette-btn palette-btn--erase"
                :class="{ 'is-selected': isEraseActive }"
                :disabled="isCardSolved"
                title="Effacer une pièce"
                aria-label="Effacer une pièce"
                @click="toggleEraseTool"
              >
                <span class="erase-icon">❌</span>
              </button>
            </div>
          </div>
          <p class="setup-instruction">
            <span v-if="!isEraseActive">Pièce sélectionnée. Clique sur une case pour la poser.</span>
            <span v-else>Outil gomme actif. Clique sur une case pour retirer la pièce.</span>
          </p>
        </div>
      </div>
    </div>

    <!-- Footer de Navigation par Carte avec Feedback Fixe -->
    <SeriesCardFooter
      :currentCard="indexCourant + 1"
      :totalCards="exercicesListe.length"
      :isSolved="isCardSolved"
      :feedback="feedback"
      :pendingHint="pendingHintTexte"
      :showReset="canResetBoard"
      @next="passerCarteSuivante"
      @reset="initCardState"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onUnmounted } from 'vue';
import { Chessboard } from '@/components/shared/Chessboard';
import type { BoardCore, DrawShape, Move, Key } from 'eg-chessboard';
import { getActiveColorFromFen, parseFenPieces, filterYellowShapes, type PieceInfo } from '@/utils/chess/fenUtils';
import { useExerciseHeader } from '@/composables/learning/useExerciseHeader';
import SeriesCardFooter, { type CardFeedback } from '@/components/learning/SeriesCardFooter.vue';
import LearningFeedbackCallout from '@/components/learning/LearningFeedbackCallout.vue';
import { parsePgn } from 'chessops/pgn';
import { parseFen } from 'chessops/fen';
import { parseSan, makeSanAndPlay } from 'chessops/san';
import { Chess } from 'chessops';
import { useChessPreferencesStore } from '@/stores/chessPreferences';
import {
  toFrenchNotation,
  getPieceDisplayName,
  ROLE_LETTERS_FR,
  CHAR_TO_ROLE,
  extractShapesAndComment,
} from '@/utils/chess/chessNotation';

const chessPreferences = useChessPreferencesStore();

export interface ExerciceCapOuPasCap {
  pgn?: string;
  fen?: string;
  couleur_joueur?: 'white' | 'black';
  shapes?: DrawShape[];
  reponses_multiple?: (boolean | string | number)[];
  reponse_oui_non?: boolean | string | number;
  reponse_attendue?: boolean | string | number;
  qcm_bonne_reponse?: number;
  move_san?: string;
  move_explication?: string;
  conseil?: string;
}

const props = withDefaults(
  defineProps<{
    consigne?: string;
    variante?: string;
    mode_clic?: 'cibles' | 'materiel' | 'prises_meilleur_coup';
    mode_setup?: 'texte' | 'memoire';
    options_reponse?: string[];
    propositions?: string[];
    question?: string;
    exercices?: ExerciceCapOuPasCap[];
    metaTitre?: string;
    metaTypeLabel?: string;
    metaChapitreNiveauLabel?: string;
  }>(),
  {
    consigne: '',
    variante: 'qcm_oui_non',
    mode_clic: 'cibles',
    mode_setup: 'memoire',
    options_reponse: () => [],
    propositions: () => [],
    question: '',
    exercices: () => [],
  }
);

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const exerciseHeader = useExerciseHeader();
const indexCourant = ref(0);
const isCardSolved = ref(false);
const boardApi = ref<BoardCore | null>(null);
const feedback = ref<CardFeedback | null>(null);

const multipleAnswers = ref<(string | boolean | number | null)[]>([]);
const singleAnswer = ref<string | boolean | number | null>(null);

// Clic Variant State
const userSelectedSquares = ref<Set<string>>(new Set());
const clicPhase = ref<'clic' | 'move'>('clic');

// Move Variant State (Multi-moves)
const foundMovesSan = ref<string[]>([]);

// Setup Variant State
const setupPhase = ref<'memorize' | 'reconstruct'>('memorize');
const hasMemorizedOnce = ref(false);
const selectedPalettePiece = ref<{ role: PieceInfo['role']; color: PieceInfo['color'] } | null>({
  role: 'pawn',
  color: 'white',
});
const isEraseActive = ref(false);
const placedPieces = ref<Map<string, { role: PieceInfo['role']; color: PieceInfo['color'] }>>(new Map());

const palettePiecesWhite: { role: PieceInfo['role'] }[] = [
  { role: 'king' },
  { role: 'queen' },
  { role: 'rook' },
  { role: 'bishop' },
  { role: 'knight' },
  { role: 'pawn' },
];

const palettePiecesBlack: { role: PieceInfo['role'] }[] = [
  { role: 'king' },
  { role: 'queen' },
  { role: 'rook' },
  { role: 'bishop' },
  { role: 'knight' },
  { role: 'pawn' },
];

const resolvedVariante = computed<'qcm_multiple' | 'qcm_oui_non' | 'move' | 'notation' | 'clic' | 'setup'>(() => {
  const v = props.variante || 'qcm_oui_non';
  if (v === 'qcm') return 'qcm_oui_non';
  if (v === 'qcm_multiple' || v === 'qcm_oui_non' || v === 'move' || v === 'notation' || v === 'clic' || v === 'setup') return v;
  return 'qcm_oui_non';
});

const canResetBoard = computed<boolean>(() => {
  return resolvedVariante.value === 'clic' || resolvedVariante.value === 'move' || resolvedVariante.value === 'setup';
});

const modeClic = computed<'cibles' | 'materiel' | 'prises_meilleur_coup'>(() => {
  return props.mode_clic || 'cibles';
});

const modeSetup = computed<'texte' | 'memoire'>(() => {
  return props.mode_setup || 'memoire';
});

const isBoardViewOnly = computed<boolean>(() => {
  if (resolvedVariante.value === 'move') {
    return isCardSolved.value;
  }
  if (resolvedVariante.value === 'clic' && modeClic.value === 'prises_meilleur_coup') {
    return clicPhase.value !== 'move' || isCardSolved.value;
  }
  return true;
});

const consigneTexte = computed<string>(() => {
  return props.consigne || 'Relève le défi Cap ou pas Cap ?';
});

const propositionsListe = computed<string[]>(() => {
  if (props.propositions && Array.isArray(props.propositions) && props.propositions.length > 0) {
    return props.propositions;
  }
  return [];
});

const questionTexte = computed<string>(() => {
  return props.question || 'Cette action est-elle possible dans cette position ?';
});

const optionsReponseListe = computed<string[]>(() => {
  if (props.options_reponse && Array.isArray(props.options_reponse) && props.options_reponse.length > 0) {
    return props.options_reponse;
  }
  return ['OUI', 'NON'];
});

const isStandardOuiNon = computed<boolean>(() => {
  const list = optionsReponseListe.value;
  return list.length === 2 && list[0].trim().toUpperCase() === 'OUI' && list[1].trim().toUpperCase() === 'NON';
});

function isOptionSelected(opt: string, optIdx: number, selectedValue: string | number | boolean | null): boolean {
  if (selectedValue === null || typeof selectedValue === 'undefined') {
    return false;
  }
  if (typeof selectedValue === 'boolean') {
    return (selectedValue && optIdx === 0) || (!selectedValue && optIdx === 1);
  }
  if (typeof selectedValue === 'number') {
    return selectedValue === optIdx;
  }
  return String(selectedValue).trim().toLowerCase() === opt.trim().toLowerCase();
}

function getOptionBtnClass(opt: string, optIdx: number, selectedValue: string | number | boolean | null): Record<string, boolean> {
  const isSelected = isOptionSelected(opt, optIdx, selectedValue);
  const upper = opt.trim().toUpperCase();
  const isOui = upper === 'OUI' || (isStandardOuiNon.value && optIdx === 0);
  const isNon = upper === 'NON' || (isStandardOuiNon.value && optIdx === 1);

  return {
    'is-selected': isSelected,
    'toggle-btn--oui': isOui,
    'toggle-btn--non': isNon,
    'toggle-btn--custom': !isOui && !isNon,
  };
}

function checkAnswerMatch(selectedOpt: string, selectedIdx: number, expected: any, optionsList: string[]): boolean {
  if (typeof expected === 'boolean') {
    if (expected === true) {
      return selectedIdx === 0 || selectedOpt.trim().toUpperCase() === 'OUI' || (Boolean(optionsList[0]) && selectedOpt.trim().toLowerCase() === optionsList[0].trim().toLowerCase());
    } else {
      return selectedIdx === 1 || selectedOpt.trim().toUpperCase() === 'NON' || (Boolean(optionsList[1]) && selectedOpt.trim().toLowerCase() === optionsList[1].trim().toLowerCase());
    }
  }
  if (typeof expected === 'number') {
    return selectedIdx === expected || String(expected) === selectedOpt.trim();
  }
  if (typeof expected === 'string') {
    const expClean = expected.trim().toLowerCase();
    const selClean = selectedOpt.trim().toLowerCase();
    if (expClean === selClean) return true;
    if (expClean === 'oui' && (selectedIdx === 0 || selClean === 'true')) return true;
    if (expClean === 'non' && (selectedIdx === 1 || selClean === 'false')) return true;
    if (expClean === '1' && selectedIdx === 0) return true;
    if (expClean === '0' && selectedIdx === 1) return true;
    return false;
  }
  return false;
}

const exercicesListe = computed<ExerciceCapOuPasCap[]>(() => {
  if (props.exercices && Array.isArray(props.exercices) && props.exercices.length > 0) {
    return props.exercices;
  }
  return [
    { pgn: '' },
    { pgn: '' },
    { pgn: '' },
    { pgn: '' },
    { pgn: '' },
  ];
});

const exerciceCourant = computed<ExerciceCapOuPasCap>(() => {
  return exercicesListe.value[indexCourant.value] || exercicesListe.value[0];
});

watch(
  [consigneTexte, indexCourant, () => exercicesListe.value.length],
  ([consigne, idx, total]) => {
    exerciseHeader?.setHeaderState({
      consigne,
      stepBadgeText: `Carte ${idx + 1} / ${total}`,
    });
  },
  { immediate: true }
);

const pendingHintTexte = computed<string>(() => {
  if (resolvedVariante.value === 'move') {
    return isMultiMove.value ? "Trouve tous les coups légaux pour continuer" : "Joue le coup attendu pour continuer";
  }
  if (resolvedVariante.value === 'notation') {
    return "Saisis la notation de chaque pièce pour continuer";
  }
  if (resolvedVariante.value === 'clic') {
    if (modeClic.value === 'materiel') return "Entoure les pièces excédentaires pour continuer";
    if (modeClic.value === 'prises_meilleur_coup') {
      return clicPhase.value === 'clic'
        ? `Entoure toutes les pièces attaquées (${userSelectedSquares.value.size} / ${targetCirclesCount.value})`
        : "Joue la meilleure prise pour continuer";
    }
    return `Entoure les pièces cibles (${userSelectedSquares.value.size} / ${targetCirclesCount.value})`;
  }
  if (resolvedVariante.value === 'setup') {
    return setupPhase.value === 'memorize' ? "Mémorise la position puis retourne la carte" : "Place les pièces sur l'échiquier pour continuer";
  }
  return "Sélectionne tes réponses pour continuer";
});

// Extraction et parsing PGN du mini-PGN courant
interface ParsedPgnData {
  fen: string;
  fenAfterMoves: string;
  orientation: 'white' | 'black';
  shapes: DrawShape[];
  moves: string[];
  alternativeMoves: string[];
  comment: string;
}

const currentPgnData = computed<ParsedPgnData>(() => {
  const rawPgn = (exerciceCourant.value?.pgn || '').trim();
  const defaultFen = exerciceCourant.value?.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const initialShapes: DrawShape[] = Array.isArray(exerciceCourant.value?.shapes) ? [...exerciceCourant.value.shapes] : [];

  if (!rawPgn) {
    return {
      fen: defaultFen,
      fenAfterMoves: defaultFen,
      orientation: exerciceCourant.value?.couleur_joueur || getActiveColorFromFen(defaultFen),
      shapes: initialShapes,
      moves: [],
      alternativeMoves: [],
      comment: (exerciceCourant.value?.move_explication || '').trim(),
    };
  }

  let fen = defaultFen;
  const fenMatch = rawPgn.match(/\[FEN\s+"([^"]+)"\]/i);
  if (fenMatch && fenMatch[1]) {
    fen = fenMatch[1].trim();
  }

  const orientation = (exerciceCourant.value?.couleur_joueur || getActiveColorFromFen(fen)) as 'white' | 'black';
  const moves: string[] = [];
  const alternativeMoves: string[] = [];
  const extractedShapes: DrawShape[] = [];
  let comment = '';

  try {
    const games = parsePgn(rawPgn);
    if (games.length > 0) {
      const game = games[0];
      const setupFen = game.headers.get('FEN') || fen;
      const setupRes = setupFen && setupFen !== 'start' ? parseFen(setupFen) : null;
      const chessSetup = setupRes && setupRes.isOk ? Chess.fromSetup(setupRes.value) : null;
      const pos = chessSetup && chessSetup.isOk ? chessSetup.value : null;

      // Extraction des commentaires et annotations shapes [%cal ...] [%csl ...]
      const allComments: string[] = [];
      if (Array.isArray(game.comments)) {
        allComments.push(...game.comments);
      }

      // Extraction de toutes les variantes au premier coup
      if (game.moves && game.moves.children.length > 0) {
        for (const [idx, child] of game.moves.children.entries()) {
          // Le coup principal (idx === 0) est traité dans la boucle suivante sur la ligne principale.
          if (idx > 0 && Array.isArray(child.data.comments)) {
            allComments.push(...child.data.comments);
          }
          if (pos) {
            const parsedMove = parseSan(pos.clone(), child.data.san);
            if (parsedMove) {
              const san = makeSanAndPlay(pos.clone(), parsedMove);
              alternativeMoves.push(san || child.data.san);
            } else {
              alternativeMoves.push(child.data.san);
            }
          } else {
            alternativeMoves.push(child.data.san);
          }
        }
      }

      let currentNode = game.moves;
      while (currentNode.children.length > 0) {
        const child = currentNode.children[0];
        if (Array.isArray(child.data.comments)) {
          allComments.push(...child.data.comments);
        }
        if (pos) {
          const parsedMove = parseSan(pos, child.data.san);
          if (parsedMove) {
            const san = makeSanAndPlay(pos, parsedMove);
            moves.push(san || child.data.san);
          } else {
            moves.push(child.data.san);
          }
        } else {
          moves.push(child.data.san);
        }
        currentNode = child;
      }

      // Parser les flèches et cercles dans les commentaires
      if (allComments.length > 0) {
        const parsed = extractShapesAndComment(allComments);
        for (const s of parsed.shapes) {
          if (!extractedShapes.some((exist) => exist.orig === s.orig && exist.dest === s.dest)) {
            extractedShapes.push(s);
          }
        }
        if (parsed.comment) {
          comment = parsed.comment;
        }
      }
    }
  } catch (e) {
    console.warn('Erreur parsePgn dans CapOuPasCapViewer:', e);
  }

  // Fallback direct sur les blocs de commentaires { ... } du PGN si non trouvés par le parser
  if (!comment || extractedShapes.length === 0) {
    const commentMatches = rawPgn.match(/\{([^}]+)\}/g);
    if (commentMatches) {
      const parsedFallback = extractShapesAndComment(commentMatches.map((m) => m.slice(1, -1)));
      for (const s of parsedFallback.shapes) {
        if (!extractedShapes.some((exist) => exist.orig === s.orig && exist.dest === s.dest)) {
          extractedShapes.push(s);
        }
      }
      if (!comment && parsedFallback.comment) {
        comment = parsedFallback.comment;
      }
    }
  }
  if (!comment && exerciceCourant.value?.move_explication) {
    comment = exerciceCourant.value.move_explication.trim();
  }

  if (extractedShapes.length === 0 && initialShapes.length > 0) {
    extractedShapes.push(...initialShapes);
  }

  // Calcul de la FEN après les coups du mini-PGN si applicable
  let fenAfterMoves = fen;
  if (moves.length > 0) {
    try {
      const setupRes = fen && fen !== 'start' ? parseFen(fen) : null;
      const chessSetup = setupRes && setupRes.isOk ? Chess.fromSetup(setupRes.value) : null;
      const pos = chessSetup && chessSetup.isOk ? chessSetup.value : null;
      if (pos) {
        for (const moveSan of moves) {
          const parsed = parseSan(pos, moveSan);
          if (parsed) {
            makeSanAndPlay(pos, parsed);
          }
        }
      }
    } catch (e) {
      console.warn('Erreur calcul FEN après coup:', e);
    }
  }

  return {
    fen,
    fenAfterMoves,
    orientation,
    shapes: extractedShapes,
    moves,
    alternativeMoves,
    comment,
  };
});

const positionExplanation = computed<string>(() => {
  return currentPgnData.value.comment || (exerciceCourant.value?.move_explication || '').trim();
});

// Multi-Move expected solutions
const expectedMovesSan = computed<string[]>(() => {
  const alts = currentPgnData.value.alternativeMoves;
  if (alts.length > 0) {
    return Array.from(new Set(alts));
  }
  const single = (exerciceCourant.value?.move_san || '').trim();
  if (single) {
    return [single];
  }
  return [];
});

const isMultiMove = computed<boolean>(() => {
  return resolvedVariante.value === 'move' && expectedMovesSan.value.length > 1;
});

// Setup FEN calculation
function buildFenFromPlacedPieces(piecesMap: Map<string, { role: PieceInfo['role']; color: PieceInfo['color'] }>, activeColor: 'white' | 'black' = 'white'): string {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const rows: string[] = [];

  const pieceRoleToChar: Record<PieceInfo['role'], string> = {
    king: 'k',
    queen: 'q',
    rook: 'r',
    bishop: 'b',
    knight: 'n',
    pawn: 'p',
  };

  for (let r = 8; r >= 1; r--) {
    let emptyCount = 0;
    let rowStr = '';

    for (let f = 0; f < 8; f++) {
      const sq = `${files[f]}${r}`;
      const p = piecesMap.get(sq);

      if (p) {
        if (emptyCount > 0) {
          rowStr += emptyCount;
          emptyCount = 0;
        }
        const char = pieceRoleToChar[p.role] || 'p';
        rowStr += p.color === 'white' ? char.toUpperCase() : char.toLowerCase();
      } else {
        emptyCount++;
      }
    }

    if (emptyCount > 0) {
      rowStr += emptyCount;
    }
    rows.push(rowStr);
  }

  const activeShort = activeColor === 'black' ? 'b' : 'w';
  return `${rows.join('/')} ${activeShort} - - 0 1`;
}

const fenAffichee = computed<string>(() => {
  if (resolvedVariante.value === 'setup') {
    if (setupPhase.value === 'reconstruct') {
      return buildFenFromPlacedPieces(placedPieces.value, couleurJoueur.value);
    }
  }
  return currentPgnData.value.fen;
});

const couleurJoueur = computed<'white' | 'black'>(() => {
  return currentPgnData.value.orientation;
});

const userClicShapes = computed<DrawShape[]>(() => {
  return Array.from(userSelectedSquares.value).map((sq) => ({
    orig: sq as Key,
    brush: 'red',
  }));
});

const initialGuideShapes = computed<DrawShape[]>(() => {
  return filterYellowShapes(currentPgnData.value.shapes) as DrawShape[];
});

const targetCircles = computed<string[]>(() => {
  const allCircles = currentPgnData.value.shapes.filter((s) => s.orig && !s.dest);
  // Seuls les cercles jaunes/oranges sont des repères visuels d'observation (non comptés dans les cibles à trouver).
  // Toutes les autres couleurs (rouge, vert, bleu, etc.) sont des cibles à trouver par l'élève.
  const targetCirclesList = allCircles.filter(
    (s) => s.brush !== 'yellow' && s.brush !== 'y' && s.brush !== 'o'
  );
  return Array.from(new Set(targetCirclesList.map((s) => s.orig.toLowerCase())));
});

const targetCirclesCount = computed<number>(() => {
  return targetCircles.value.length;
});

const shapesAffichees = computed<DrawShape[]>(() => {
  if (isCardSolved.value) {
    return currentPgnData.value.shapes;
  }
  if (resolvedVariante.value === 'clic') {
    return [...initialGuideShapes.value, ...userClicShapes.value];
  }
  if (resolvedVariante.value === 'setup' && setupPhase.value === 'reconstruct') {
    return [];
  }
  return initialGuideShapes.value;
});

export interface BoardPieceItem {
  id: string;
  role: 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
  color: 'white' | 'black';
  square: string;
  letterFr: string;
  expectedNotation: string;
  label: string;
}

function extractPiecesFromFen(fen: string): BoardPieceItem[] {
  if (!fen || typeof fen !== 'string') return [];
  const cleanFen = fen.trim();
  const placement = cleanFen.split(' ')[0] || '';
  const rows = placement.split('/');
  if (rows.length !== 8) return [];

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const pieces: BoardPieceItem[] = [];

  const roleOrder: Record<string, number> = {
    king: 1,
    queen: 2,
    rook: 3,
    bishop: 4,
    knight: 5,
    pawn: 6,
  };

  rows.forEach((rowStr, rowIndex) => {
    const rank = 8 - rowIndex;
    let fileIdx = 0;

    for (let i = 0; i < rowStr.length; i++) {
      const char = rowStr[i];
      if (char >= '1' && char <= '8') {
        fileIdx += parseInt(char, 10);
      } else {
        const file = files[fileIdx] || 'a';
        const square = `${file}${rank}`;
        const isWhite = char === char.toUpperCase();
        const color: 'white' | 'black' = isWhite ? 'white' : 'black';
        const lower = char.toLowerCase();

        const role = CHAR_TO_ROLE[lower] || 'pawn';
        const letterFr = ROLE_LETTERS_FR[role] || '';
        const label = getPieceDisplayName(role, color);
        const expectedNotation = `${letterFr}${square}`;

        pieces.push({
          id: `${color}-${letterFr || 'P'}-${square}-${pieces.length}`,
          role,
          color,
          square,
          letterFr,
          expectedNotation,
          label,
        });

        fileIdx++;
      }
    }
  });

  pieces.sort((a, b) => {
    if (a.color !== b.color) {
      return a.color === 'white' ? -1 : 1;
    }
    const orderA = roleOrder[a.role] || 99;
    const orderB = roleOrder[b.role] || 99;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return a.square.localeCompare(b.square);
  });

  return pieces;
}

const currentBoardPieces = computed<BoardPieceItem[]>(() => {
  return extractPiecesFromFen(currentPgnData.value.fen);
});

// Description textuelle des pièces pour le mode setup texte
const textualPieceDescription = computed<string>(() => {
  const pieces = currentBoardPieces.value;
  const whites = pieces.filter((p) => p.color === 'white').map((p) => p.expectedNotation);
  const blacks = pieces.filter((p) => p.color === 'black').map((p) => p.expectedNotation);

  const parts: string[] = [];
  if (whites.length > 0) {
    parts.push(`Blancs : ${whites.join(', ')}`);
  }
  if (blacks.length > 0) {
    parts.push(`Noirs : ${blacks.join(', ')}`);
  }
  return parts.join(' — ');
});

const notationInputs = ref<string[]>([]);

const cleanNotation = (raw: string): string => {
  return (raw || '').trim();
};

const isNotationRowValid = (idx: number): boolean | null => {
  const val = cleanNotation(notationInputs.value[idx] || '');
  if (!val) return null;

  const item = currentBoardPieces.value[idx];
  if (!item) return null;

  if (val === item.expectedNotation) {
    return true;
  }

  // Check among identical piece types on the board with exact case match
  const samePieces = currentBoardPieces.value.filter(
    (p) => p.role === item.role && p.color === item.color
  );
  const matchingPiece = samePieces.find((p) => p.expectedNotation === val);
  if (matchingPiece) {
    const firstOccurIdx = currentBoardPieces.value.findIndex(
      (p, i) => p.role === item.role && p.color === item.color && cleanNotation(notationInputs.value[i] || '') === val
    );
    if (firstOccurIdx === idx) {
      return true;
    }
  }

  return false;
};

const onNotationInput = (idx: number, val: string) => {
  if (isCardSolved.value) return;

  notationInputs.value[idx] = val;

  const pieces = currentBoardPieces.value;
  if (pieces.length === 0) return;

  const allFilled = notationInputs.value.length === pieces.length &&
    notationInputs.value.every((v) => (v || '').trim().length > 0);

  const allCorrect = pieces.every((_, i) => isNotationRowValid(i) === true);

  if (allCorrect) {
    isCardSolved.value = true;
    feedback.value = {
      type: 'success',
      message: 'Bravo ! Toutes les notations de pièces sont exactes.',
    };
    if (boardApi.value) {
      boardApi.value.setShapes(currentPgnData.value.shapes);
    }
  } else if (allFilled) {
    feedback.value = {
      type: 'danger',
      message: "Certaines notations sont inexactes. Vérifie l'initiale de la pièce et les coordonnées.",
    };
  } else {
    feedback.value = null;
  }
};

// Material Balance Calculation
interface MaterialBalance {
  isBalanced: boolean;
  whiteExcess: Record<string, number>;
  blackExcess: Record<string, number>;
  totalExcessPieces: number;
}

function calculateMaterialBalance(fen: string): MaterialBalance {
  const pieces = parseFenPieces(fen);
  const countsWhite: Record<string, number> = { king: 0, queen: 0, rook: 0, bishop: 0, knight: 0, pawn: 0 };
  const countsBlack: Record<string, number> = { king: 0, queen: 0, rook: 0, bishop: 0, knight: 0, pawn: 0 };

  for (const p of pieces) {
    if (p.color === 'white') {
      countsWhite[p.role] = (countsWhite[p.role] || 0) + 1;
    } else {
      countsBlack[p.role] = (countsBlack[p.role] || 0) + 1;
    }
  }

  const whiteExcess: Record<string, number> = {};
  const blackExcess: Record<string, number> = {};
  let totalExcess = 0;

  for (const role of ['queen', 'rook', 'bishop', 'knight', 'pawn']) {
    const diff = (countsWhite[role] || 0) - (countsBlack[role] || 0);
    if (diff > 0) {
      whiteExcess[role] = diff;
      totalExcess += diff;
    } else if (diff < 0) {
      blackExcess[role] = Math.abs(diff);
      totalExcess += Math.abs(diff);
    }
  }

  return {
    isBalanced: totalExcess === 0,
    whiteExcess,
    blackExcess,
    totalExcessPieces: totalExcess,
  };
}

// Clic Verification
const verifierClic = () => {
  if (isCardSolved.value) return;

  if (modeClic.value === 'materiel') {
    const balance = calculateMaterialBalance(currentPgnData.value.fen);
    const selectedList = Array.from(userSelectedSquares.value);
    const pieces = parseFenPieces(currentPgnData.value.fen);

    const selectedPieces = selectedList
      .map((sq) => pieces.find((p) => p.square.toLowerCase() === sq.toLowerCase()))
      .filter((p): p is PieceInfo => Boolean(p));

    if (selectedPieces.length !== balance.totalExcessPieces) {
      return;
    }

    // Check if the selected pieces match the excess by color and role
    const selWhite: Record<string, number> = {};
    const selBlack: Record<string, number> = {};

    for (const sp of selectedPieces) {
      if (sp.color === 'white') {
        selWhite[sp.role] = (selWhite[sp.role] || 0) + 1;
      } else {
        selBlack[sp.role] = (selBlack[sp.role] || 0) + 1;
      }
    }

    let isMatch = true;
    for (const [role, count] of Object.entries(balance.whiteExcess)) {
      if ((selWhite[role] || 0) !== count) isMatch = false;
    }
    for (const [role, count] of Object.entries(balance.blackExcess)) {
      if ((selBlack[role] || 0) !== count) isMatch = false;
    }

    if (isMatch) {
      isCardSolved.value = true;
      feedback.value = {
        type: 'success',
        message: 'Bravo ! Tu as correctement identifié les pièces en plus.',
      };
      if (boardApi.value) {
        boardApi.value.setShapes(currentPgnData.value.shapes);
      }
    } else {
      feedback.value = {
        type: 'danger',
        message: 'Les pièces sélectionnées ne correspondent pas au différentiel de matériel.',
      };
    }
  } else {
    // Mode cibles précises [%csl]
    const targets = targetCircles.value;
    const selected = Array.from(userSelectedSquares.value).map((s) => s.toLowerCase());

    if (targets.length === 0) {
      return;
    }

    if (selected.length === targets.length) {
      const allFound = targets.every((t) => selected.includes(t));
      if (allFound) {
        if (modeClic.value === 'prises_meilleur_coup') {
          clicPhase.value = 'move';
          feedback.value = {
            type: 'success',
            message: "Bravo ! Toutes les prises ont été identifiées. Étape 2/2 : Joue maintenant la meilleure prise !",
          };
        } else {
          isCardSolved.value = true;
          feedback.value = {
            type: 'success',
            message: 'Bravo ! Toutes les cibles ont été trouvées.',
          };
          if (boardApi.value) {
            boardApi.value.setShapes(currentPgnData.value.shapes);
          }
        }
      } else {
        feedback.value = {
          type: 'danger',
          message: modeClic.value === 'prises_meilleur_coup'
            ? 'Certaines pièces sélectionnées ne sont pas des prises possibles.'
            : 'Certaines pièces ou cases sélectionnées ne sont pas des cibles.',
        };
      }
    } else if (selected.length > targets.length) {
      feedback.value = {
        type: 'danger',
        message: modeClic.value === 'prises_meilleur_coup'
          ? 'Tu as sélectionné trop de pièces. Clique sur une case pour désélectionner.'
          : 'Tu as sélectionné trop de cibles.',
      };
    } else {
      feedback.value = null;
    }
  }
};

const verifierPasDeDifference = () => {
  if (isCardSolved.value) return;

  const balance = calculateMaterialBalance(currentPgnData.value.fen);
  if (balance.isBalanced) {
    isCardSolved.value = true;
    feedback.value = {
      type: 'success',
      message: 'Exact ! Le matériel est parfaitement égal entre les Blancs et les Noirs.',
    };
    if (boardApi.value) {
      boardApi.value.setShapes(currentPgnData.value.shapes);
    }
  } else {
    feedback.value = {
      type: 'danger',
      message: 'Il y a bien une différence de matériel dans cette position. Observe attentivement !',
    };
  }
};

// Setup / Placement Verification
const verifierSetup = () => {
  if (isCardSolved.value) return;

  const targetPieces = parseFenPieces(currentPgnData.value.fen);
  if (placedPieces.value.size !== targetPieces.length) {
    return;
  }

  let isMatch = true;
  for (const tp of targetPieces) {
    const placed = placedPieces.value.get(tp.square);
    if (!placed || placed.role !== tp.role || placed.color !== tp.color) {
      isMatch = false;
      break;
    }
  }

  if (isMatch) {
    isCardSolved.value = true;
    feedback.value = {
      type: 'success',
      message: 'Parfait ! Tu as reproduit exactement la position.',
    };
    if (boardApi.value) {
      boardApi.value.setShapes(currentPgnData.value.shapes);
    }
  }
};

const selectPalettePiece = (role: PieceInfo['role'], color: PieceInfo['color']) => {
  selectedPalettePiece.value = { role, color };
  isEraseActive.value = false;
};

const toggleEraseTool = () => {
  isEraseActive.value = !isEraseActive.value;
};

const passerEnReconstitution = () => {
  setupPhase.value = 'reconstruct';
  if (!hasMemorizedOnce.value) {
    hasMemorizedOnce.value = true;
    placedPieces.value = new Map();
    nextTick(() => {
      if (boardApi.value) {
        boardApi.value.setPosition('8/8/8/8/8/8/8/8 w - - 0 1');
        boardApi.value.setShapes([]);
      }
    });
  } else {
    nextTick(() => {
      if (boardApi.value) {
        const fenReconstituee = buildFenFromPlacedPieces(placedPieces.value, couleurJoueur.value);
        boardApi.value.setPosition(fenReconstituee);
        boardApi.value.setShapes([]);
      }
    });
  }
};

// Square Click Handler
const onSquareClick = (square: string) => {
  if (isCardSolved.value) return;

  const cleanSquare = square.toLowerCase();

  if (resolvedVariante.value === 'clic') {
    if (modeClic.value === 'prises_meilleur_coup' && clicPhase.value === 'move') {
      return;
    }
    if (userSelectedSquares.value.has(cleanSquare)) {
      userSelectedSquares.value.delete(cleanSquare);
    } else {
      userSelectedSquares.value.add(cleanSquare);
    }
    // Trigger reactivity
    userSelectedSquares.value = new Set(userSelectedSquares.value);
    verifierClic();
  } else if (resolvedVariante.value === 'setup' && setupPhase.value === 'reconstruct') {
    if (isEraseActive.value) {
      placedPieces.value.delete(cleanSquare);
    } else if (selectedPalettePiece.value) {
      placedPieces.value.set(cleanSquare, { ...selectedPalettePiece.value });
    }
    placedPieces.value = new Map(placedPieces.value);

    const newFen = buildFenFromPlacedPieces(placedPieces.value, couleurJoueur.value);
    if (boardApi.value) {
      boardApi.value.setPosition(newFen);
    }
    verifierSetup();
  }
};

let moveTimeout: ReturnType<typeof setTimeout> | null = null;

const triggerDelayedMove = () => {
  if (moveTimeout) {
    clearTimeout(moveTimeout);
    moveTimeout = null;
  }

  if (
    currentPgnData.value.moves.length > 0 &&
    resolvedVariante.value !== 'move' &&
    resolvedVariante.value !== 'setup' &&
    resolvedVariante.value !== 'clic'
  ) {
    const moveSan = currentPgnData.value.moves[0];
    moveTimeout = setTimeout(() => {
      if (boardApi.value) {
        boardApi.value.move(moveSan);
        boardApi.value.setShapes(shapesAffichees.value);
      }
    }, 300);
  }
};

onUnmounted(() => {
  if (moveTimeout) {
    clearTimeout(moveTimeout);
    moveTimeout = null;
  }
});

const initCardState = () => {
  if (moveTimeout) {
    clearTimeout(moveTimeout);
    moveTimeout = null;
  }

  isCardSolved.value = false;
  feedback.value = null;
  singleAnswer.value = null;
  multipleAnswers.value = propositionsListe.value.map(() => null);
  notationInputs.value = currentBoardPieces.value.map(() => '');
  userSelectedSquares.value = new Set();
  clicPhase.value = 'clic';
  foundMovesSan.value = [];
  setupPhase.value = modeSetup.value === 'texte' ? 'reconstruct' : 'memorize';
  hasMemorizedOnce.value = modeSetup.value === 'texte';
  placedPieces.value = new Map();

  nextTick(() => {
    if (boardApi.value) {
      const initialFen = resolvedVariante.value === 'setup' && modeSetup.value === 'texte'
        ? '8/8/8/8/8/8/8/8 w - - 0 1'
        : currentPgnData.value.fen;

      boardApi.value.setPosition(initialFen);
      boardApi.value.setShapes(shapesAffichees.value);
      triggerDelayedMove();
    }
  });
};

watch(indexCourant, () => {
  initCardState();
}, { immediate: true });

const onBoardCreated = (api: BoardCore) => {
  boardApi.value = api;
  if (shapesAffichees.value.length > 0) {
    api.setShapes(shapesAffichees.value);
  }
  triggerDelayedMove();
};

const setMultipleAnswer = (propIdx: number, val: boolean | string, optIdx?: number) => {
  if (isCardSolved.value) return;

  const actualIdx = typeof optIdx === 'number' ? optIdx : (val === true ? 0 : 1);
  const actualStr = typeof val === 'string' ? val : (val === true ? (optionsReponseListe.value[0] || 'OUI') : (optionsReponseListe.value[1] || 'NON'));

  multipleAnswers.value[propIdx] = actualStr;

  const allAnswered = multipleAnswers.value.length > 0 &&
    multipleAnswers.value.every((ans) => ans !== null && typeof ans !== 'undefined');

  if (allAnswered) {
    const expected = exerciceCourant.value.reponses_multiple || [];
    let isAllCorrect = true;

    for (let i = 0; i < propositionsListe.value.length; i++) {
      const expVal = typeof expected[i] !== 'undefined' ? expected[i] : true;
      const userAns = multipleAnswers.value[i];
      const userOptIdx = optionsReponseListe.value.findIndex(
        (o) => o.trim().toLowerCase() === String(userAns).trim().toLowerCase()
      );
      if (!checkAnswerMatch(String(userAns), userOptIdx >= 0 ? userOptIdx : actualIdx, expVal, optionsReponseListe.value)) {
        isAllCorrect = false;
        break;
      }
    }

    if (isAllCorrect) {
      isCardSolved.value = true;
      feedback.value = {
        type: 'success',
        message: 'Excellent ! Toutes tes réponses sont exactes.',
      };
      if (boardApi.value) {
        boardApi.value.setShapes(currentPgnData.value.shapes);
      }
    } else {
      feedback.value = {
        type: 'danger',
        message: 'Certaines réponses sont inexactes. Modifie tes choix.',
      };
    }
  } else {
    feedback.value = null;
  }
};

const setSingleAnswer = (val: boolean | string, optIdx?: number) => {
  if (isCardSolved.value) return;

  const actualIdx = typeof optIdx === 'number' ? optIdx : (val === true ? 0 : 1);
  const actualStr = typeof val === 'string' ? val : (val === true ? (optionsReponseListe.value[0] || 'OUI') : (optionsReponseListe.value[1] || 'NON'));

  singleAnswer.value = actualStr;

  let expected: any = true;
  if (typeof exerciceCourant.value.reponse_attendue !== 'undefined') {
    expected = exerciceCourant.value.reponse_attendue;
  } else if (typeof exerciceCourant.value.reponse_oui_non !== 'undefined') {
    expected = exerciceCourant.value.reponse_oui_non;
  } else if (typeof exerciceCourant.value.qcm_bonne_reponse === 'number') {
    expected = exerciceCourant.value.qcm_bonne_reponse;
  }

  const isMatch = checkAnswerMatch(actualStr, actualIdx, expected, optionsReponseListe.value);

  if (isMatch) {
    isCardSolved.value = true;
    feedback.value = {
      type: 'success',
      message: "Bravo ! C'est la bonne réponse.",
    };
    if (boardApi.value) {
      boardApi.value.setShapes(currentPgnData.value.shapes);
    }
  } else {
    feedback.value = {
      type: 'danger',
      message: 'Mauvaise réponse. Réessaie !',
    };
  }
};

const verifierCoup = (move: Move) => {
  if (isCardSolved.value) return;

  const isMoveVariant = resolvedVariante.value === 'move';
  const isPrisesMeilleurCoupPhase2 = resolvedVariante.value === 'clic' && modeClic.value === 'prises_meilleur_coup' && clicPhase.value === 'move';

  if (!isMoveVariant && !isPrisesMeilleurCoupPhase2) return;

  const playerColorShort = (couleurJoueur.value === 'black') ? 'b' : 'w';

  if (move.color !== playerColorShort) {
    return;
  }

  if (isPrisesMeilleurCoupPhase2) {
    // Mode Clic - Étape 2 : Meilleure prise
    const greenArrow = currentPgnData.value.shapes.find(
      (s) => s.brush === 'green' && s.orig && s.dest
    );
    const greenCircle = currentPgnData.value.shapes.find(
      (s) => s.brush === 'green' && s.orig && !s.dest
    );
    const expectedSan = (exerciceCourant.value.move_san || currentPgnData.value.moves[0] || '').trim();

    const moveFrom = (move.from || (move as any).orig || '').toLowerCase();
    const moveTo = (move.to || (move as any).dest || '').toLowerCase();

    let isMatch = false;
    if (greenCircle && greenCircle.orig) {
      // Priorité 1 : La cible du meilleur coup est désignée par le cercle vert [%csl G...]
      isMatch = moveTo === greenCircle.orig.toLowerCase();
    } else if (expectedSan) {
      isMatch = (move.san && (move.san === expectedSan || move.san.replace(/[+#]/g, '') === expectedSan.replace(/[+#]/g, ''))) || false;
    } else if (greenArrow && greenArrow.orig && greenArrow.dest) {
      isMatch = moveFrom === greenArrow.orig.toLowerCase() &&
                moveTo === greenArrow.dest.toLowerCase();
    } else if (currentPgnData.value.moves.length > 0) {
      isMatch = currentPgnData.value.moves.some(
        (m) => move.san && (m === move.san || m.replace(/[+#]/g, '') === move.san.replace(/[+#]/g, ''))
      );
    }

    if (isMatch) {
      isCardSolved.value = true;
      feedback.value = {
        type: 'success',
        message: exerciceCourant.value.move_explication || 'Bravo ! Excellente prise !',
      };
      if (boardApi.value) {
        boardApi.value.setShapes(currentPgnData.value.shapes);
      }
    } else {
      boardApi.value?.undoLastMove();
      feedback.value = {
        type: 'danger',
        message: exerciceCourant.value.move_explication || "Ce n'est pas la meilleure prise. Observe la valeur des pièces et réessaie !",
      };
    }
    return;
  }

  if (isMoveVariant && isMultiMove.value) {
    // Mode Multi-moves
    const expectedList = expectedMovesSan.value;
    const isExpected = expectedList.some((exp) => exp === move.san || exp.replace(/[+#]/g, '') === move.san.replace(/[+#]/g, ''));

    if (isExpected) {
      if (!foundMovesSan.value.includes(move.san)) {
        foundMovesSan.value.push(move.san);
      }

      if (foundMovesSan.value.length >= expectedList.length) {
        isCardSolved.value = true;
        feedback.value = {
          type: 'success',
          message: exerciceCourant.value.move_explication || `Bravo ! Tu as trouvé tous les ${expectedList.length} coups possibles.`,
        };
        if (boardApi.value) {
          boardApi.value.setShapes(currentPgnData.value.shapes);
        }
      } else {
        feedback.value = {
          type: 'success',
          message: `Coup trouvé (${foundMovesSan.value.length}/${expectedList.length}) ! Cherche les autres.`,
        };
        setTimeout(() => {
          if (boardApi.value && !isCardSolved.value) {
            boardApi.value.setPosition(currentPgnData.value.fen);
          }
        }, 700);
      }
    } else {
      boardApi.value?.undoLastMove();
      feedback.value = {
        type: 'danger',
        message: "Ce coup ne répond pas à la consigne. Réessaie !",
      };
    }
  } else {
    // Mode coup unique (move)
    const expectedSan = (exerciceCourant.value.move_san || currentPgnData.value.moves[0] || '').trim();

    const isMatch = (
      (expectedSan && (move.san === expectedSan || move.san.replace(/[+#]/g, '') === expectedSan.replace(/[+#]/g, ''))) ||
      (currentPgnData.value.moves.length > 0 && currentPgnData.value.moves.some((m) => m === move.san || m.replace(/[+#]/g, '') === move.san.replace(/[+#]/g, '')))
    );

    if (isMatch) {
      isCardSolved.value = true;
      feedback.value = {
        type: 'success',
        message: exerciceCourant.value.move_explication || 'Bien joué ! Coup gagnant.',
      };
      if (boardApi.value) {
        boardApi.value.setShapes(currentPgnData.value.shapes);
      }
    } else {
      boardApi.value?.undoLastMove();
      feedback.value = {
        type: 'danger',
        message: exerciceCourant.value.move_explication || "Ce n'est pas le bon coup. Réessaie !",
      };
    }
  }
};

const passerCarteSuivante = () => {
  if (indexCourant.value < exercicesListe.value.length - 1) {
    indexCourant.value++;
  } else {
    emit('success');
  }
};
</script>
