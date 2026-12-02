<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="backDefaultHref"></ion-back-button>
        </ion-buttons>
        <ion-title>Analyse de la partie</ion-title>
        <ion-buttons slot="end">
          <ion-button
            fill="clear"
            title="Copier le PGN"
            aria-label="Copier le PGN dans le presse-papier"
            @click="copyPgn"
          >
            <ion-icon slot="icon-only" :icon="copyOutline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" :scroll-y="true" class="ion-padding">
      <div class="analysis-layout safe-area-wrapper" :class="{ 'landscape-wrapper': isLandscape }">
        <!-- Carte d'information méta -->
        <div class="dame-meta-card" v-if="isReady">
          <div class="meta-main">
            <div class="meta-left">
              <h2 class="player-title">Revue de partie</h2>
              <p class="game-type-subtitle">
                <template v-if="gameReviewReport">
                  Précision : Blancs {{ gameReviewReport.accuracy.white }}% • Noirs {{ gameReviewReport.accuracy.black }}%
                </template>
                <template v-else>
                  Historique coup par coup // {{ historyMoves.length }} tours joués
                </template>
              </p>
            </div>
            <div class="meta-right">
              <!-- Voyant d'état moteur Stockfish -->
              <span
                class="engine-status-indicator"
                :class="[`engine-status-${engineStatus}`, { 'is-clickable': engineStatus === 'error' }]"
                :title="engineStatus === 'error' ? 'Erreur moteur — Cliquer pour redémarrer Stockfish' : `État du moteur IA : ${engineStatusLabel}`"
                @click="engineStatus === 'error' ? recoverEngine() : undefined"
              >
                <span class="status-dot"></span>
                <span class="status-label">{{ engineStatusLabel }}</span>
              </span>

              <span class="ply-badge">
                Coup {{ activePly }} / {{ totalPlyCount }} {{ activePly === 0 ? '(Début)' : '' }}
              </span>
              <span
                v-if="isLiveAnalysis"
                class="eval-badge"
                :class="{
                  'is-white': currentEvaluation ? (currentEvaluation.whiteScoreValue ?? 0) >= 0 : true,
                  'is-black': currentEvaluation ? (currentEvaluation.whiteScoreValue ?? 0) < 0 : false
                }"
              >
                {{ currentEvaluation ? formatEvaluationScore(currentEvaluation) : '...' }}
              </span>
            </div>
          </div>
        </div>

        <div class="main-container" :class="{ 'landscape-mode': isLandscape }">
          <div class="board-section">
            <div class="board-wrapper-with-eval">
              <!-- Barre d'évaluation Stockfish 19 -->
              <div v-if="isLiveAnalysis" class="analysis-eval-bar-container">
                <div class="analysis-eval-bar">
                  <div class="analysis-eval-fill" :style="{ '--eval-percent': `${evalBarPercent}%` }"></div>
                </div>
                <div class="analysis-eval-label">
                  {{ currentEvaluation ? formatEvaluationScore(currentEvaluation) : '...' }}
                </div>
              </div>

              <div class="board-container">
                <!-- Échiquier (Mode Lecture Seule) -->
                <Chessboard 
                  v-if="isReady"
                  :key="`board-analysis-${boardKey}`"
                  :board-config="boardConfig"
                  :stockfish-config="analysisStockfishConfig"
                  @board-created="handleBoardCreated"
                  @move="handleMove"
                  @evaluation="handleEvaluation"
                  @engine-status="handleEngineStatus"
                  @stockfish-hint="handleStockfishHint"
                />
              </div>
            </div>
          </div>

          <!-- Section Historique et Navigation -->
          <div class="side-section" v-if="isReady">
            <div class="analysis-controls">
              <!-- Actions d'analyse Stockfish 19 -->
              <div class="analysis-actions-toolbar">
                <ion-button
                  expand="block"
                  :fill="isLiveAnalysis ? 'solid' : 'outline'"
                  :color="isLiveAnalysis ? 'success' : 'primary'"
                  @click="toggleLiveAnalysis"
                >
                  <ion-icon slot="start" :icon="isLiveAnalysis ? pauseOutline : playOutline"></ion-icon>
                  <span>{{ isLiveAnalysis ? 'Stop' : 'Éval direct' }}</span>
                </ion-button>

                <ion-button
                  expand="block"
                  fill="outline"
                  color="secondary"
                  :disabled="engineStatus === 'searching' && !isLiveAnalysis"
                  @click="requestHint"
                >
                  <ion-icon slot="start" :icon="bulbOutline"></ion-icon>
                  <span>{{ engineStatus === 'searching' && !isLiveAnalysis ? 'Calcul...' : 'Conseil' }}</span>
                </ion-button>

                <ion-button
                  expand="block"
                  :fill="isReviewing ? 'solid' : 'outline'"
                  :color="isReviewing ? 'warning' : 'tertiary'"
                  :disabled="!isReviewing && historyMoves.length === 0"
                  @click="toggleReview"
                >
                  <ion-icon slot="start" :icon="ribbonOutline"></ion-icon>
                  <span>{{ isReviewing ? 'Annuler' : 'Bilan' }}</span>
                </ion-button>
              </div>

              <!-- Message informatif de conseil / statut -->
              <div v-if="hintFeedbackMessage" class="analysis-hint-message">
                <ion-icon :icon="informationCircleOutline"></ion-icon>
                <span>{{ hintFeedbackMessage }}</span>
              </div>

              <!-- Progression de la revue post-mortem -->
              <div v-if="isReviewing" class="analysis-review-progress">
                <div class="review-progress-text">
                  <span>Revue en cours...</span>
                  <span>{{ reviewProgress }}%</span>
                </div>
                <ion-progress-bar :value="reviewProgress / 100"></ion-progress-bar>
              </div>

              <!-- Carte Bilan post-mortem -->
              <div v-if="gameReviewReport && !isReviewing" class="analysis-review-card">
                <div class="review-header">
                  <h3>Bilan de la partie</h3>
                  <ion-button fill="clear" size="small" @click="closeReviewReport">
                    <ion-icon slot="icon-only" :icon="closeOutline"></ion-icon>
                  </ion-button>
                </div>
                <div class="accuracy-grid">
                  <div class="accuracy-box white-box">
                    <span class="acc-title">Précision Blancs</span>
                    <span class="acc-value">{{ gameReviewReport.accuracy.white }}%</span>
                  </div>
                  <div class="accuracy-box black-box">
                    <span class="acc-title">Précision Noirs</span>
                    <span class="acc-value">{{ gameReviewReport.accuracy.black }}%</span>
                  </div>
                </div>
                <div class="judgement-summary-grid">
                  <span v-if="reviewSummaryCounts.brilliant > 0" class="judgement-pill judgement-brilliant">
                    !! {{ reviewSummaryCounts.brilliant }}
                  </span>
                  <span v-if="reviewSummaryCounts.best > 0" class="judgement-pill judgement-best">
                    ★ {{ reviewSummaryCounts.best }}
                  </span>
                  <span v-if="reviewSummaryCounts.excellent > 0" class="judgement-pill judgement-excellent">
                    ✓ {{ reviewSummaryCounts.excellent }}
                  </span>
                  <span v-if="reviewSummaryCounts.good > 0" class="judgement-pill judgement-good">
                    • {{ reviewSummaryCounts.good }}
                  </span>
                  <span v-if="reviewSummaryCounts.inaccuracy > 0" class="judgement-pill judgement-inaccuracy">
                    ?! {{ reviewSummaryCounts.inaccuracy }}
                  </span>
                  <span v-if="reviewSummaryCounts.mistake > 0" class="judgement-pill judgement-mistake">
                    ? {{ reviewSummaryCounts.mistake }}
                  </span>
                  <span v-if="reviewSummaryCounts.blunder > 0" class="judgement-pill judgement-blunder">
                    ?? {{ reviewSummaryCounts.blunder }}
                  </span>
                  <span v-if="reviewSummaryCounts.missed_win > 0" class="judgement-pill judgement-missed-win">
                    ✗ {{ reviewSummaryCounts.missed_win }}
                  </span>
                </div>
              </div>

              <!-- Fiche didactique du coup analysé en mode Bilan -->
              <div v-if="gameReviewReport && !isReviewing && selectedMoveAnalysis" class="analysis-move-card">
                <div class="move-card-header">
                  <div class="move-title-group">
                    <span class="move-label">{{ selectedMoveLabel }}</span>
                    <span :class="['judgement-pill', judgementConfig[selectedMoveAnalysis.judgement].class]">
                      {{ judgementConfig[selectedMoveAnalysis.judgement].symbol }} {{ judgementConfig[selectedMoveAnalysis.judgement].label }}
                    </span>
                  </div>
                  <div class="move-nav-mini">
                    <button
                      type="button"
                      class="mini-nav-btn"
                      :disabled="activePly <= 1"
                      title="Coup précédent"
                      @click="viewPrev"
                    >
                      <ion-icon :icon="chevronBackOutline"></ion-icon>
                    </button>
                    <button
                      type="button"
                      class="mini-nav-btn"
                      :disabled="activePly >= totalPlyCount"
                      title="Coup suivant"
                      @click="viewNext"
                    >
                      <ion-icon :icon="chevronForwardOutline"></ion-icon>
                    </button>
                  </div>
                </div>

                <div class="move-details-grid">
                  <div class="move-detail-row played-row">
                    <span class="detail-label">Coup joué :</span>
                    <span class="detail-move played-move">
                      <span class="arrow-indicator" :class="`arrow-${judgementConfig[selectedMoveAnalysis.judgement].brush}`">➔</span>
                      <span v-safe-html="formatSan(selectedMoveAnalysis.san)"></span>
                    </span>
                  </div>
                  <div v-if="activeUndoneMoves.length > 0" class="move-detail-row undone-row">
                    <span class="detail-label">Coup(s) repris :</span>
                    <span class="detail-move undone-move">
                      <span class="arrow-indicator arrow-yellow">↺</span>
                      <span v-safe-html="formatSan(activeUndoneMoves.join(', '))"></span>
                    </span>
                  </div>
                  <div v-if="selectedMoveAnalysis.bestMoveSan && selectedMoveAnalysis.bestMoveUci !== selectedMoveAnalysis.uci" class="move-detail-row best-row">
                    <span class="detail-label">Meilleur coup :</span>
                    <span class="detail-move best-move">
                      <span class="arrow-indicator arrow-green">➔</span>
                      <span v-safe-html="formatSan(selectedMoveAnalysis.bestMoveSan)"></span>
                    </span>
                  </div>
                </div>

                <div v-if="selectedMoveAnalysis.comment" class="move-comment">
                  {{ selectedMoveAnalysis.comment }}
                </div>

                <div class="move-toggle-actions">
                  <button
                    type="button"
                    :class="['step-toggle-btn', { 'is-active': isViewingBeforeMove }]"
                    @click="toggleBeforeAfter(true)"
                  >
                    Avant le coup
                  </button>
                  <button
                    type="button"
                    :class="['step-toggle-btn', { 'is-active': !isViewingBeforeMove }]"
                    @click="toggleBeforeAfter(false)"
                  >
                    Après le coup
                  </button>
                </div>
              </div>

              <!-- Variante PV -->
              <div
                v-if="isLiveAnalysis && currentEvaluation && currentEvaluation.pv && currentEvaluation.pv.length > 0"
                class="analysis-pv-info"
              >
                <strong>Meilleure suite :</strong> {{ currentEvaluation.pv.slice(0, 5).join(' ') }}
              </div>

              <!-- Bandeau coup(s) repris hors mode Bilan -->
              <div
                v-if="(!gameReviewReport || isReviewing) && activeUndoneMoves.length > 0"
                class="analysis-undone-banner"
              >
                <span class="undone-banner-label">↺ Coup(s) repris à ce tour :</span>
                <span class="undone-banner-moves" v-safe-html="formatSan(activeUndoneMoves.join(', '))"></span>
              </div>

              <div class="history-controls">
                <!-- Navigation toolbar -->
                <ion-grid class="ion-no-padding">
                  <ion-row>
                    <ion-col size="3">
                      <ion-button fill="clear" @click="viewFirst">
                        <ion-icon slot="icon-only" :icon="playBackOutline"></ion-icon>
                      </ion-button>
                    </ion-col>
                    <ion-col size="3">
                      <ion-button fill="clear" @click="viewPrev">
                        <ion-icon slot="icon-only" :icon="chevronBackOutline"></ion-icon>
                      </ion-button>
                    </ion-col>
                    <ion-col size="3">
                      <ion-button fill="clear" @click="viewNext">
                        <ion-icon slot="icon-only" :icon="chevronForwardOutline"></ion-icon>
                      </ion-button>
                    </ion-col>
                    <ion-col size="3">
                      <ion-button fill="clear" @click="viewLast">
                        <ion-icon slot="icon-only" :icon="playForwardOutline"></ion-icon>
                      </ion-button>
                    </ion-col>
                  </ion-row>
                </ion-grid>

                <!-- Historique structuré en tableau -->
                <div class="move-history-container" ref="historyScrollContainer">
                  <div class="move-start-row" v-if="historyMoves.length > 0">
                    <button 
                      type="button"
                      :class="['start-position-btn', { 'active-move': activePly === 0 }]"
                      @click="viewFirst"
                    >
                      <ion-icon :icon="playBackOutline"></ion-icon>
                      <span>Position initiale</span>
                    </button>
                  </div>
                  <div class="move-table">
                    <div v-for="(row, rIdx) in groupedHistory" :key="rIdx" class="move-table-row">
                      <div v-for="move in row" :key="move.number" class="move-group">
                        <span class="move-num">{{ move.number }}.</span>
                        <span 
                          :class="['move-san', { 'active-move': move.white.ply === activePly }]"
                          @click="viewPly(move.white.ply)"
                        >
                          <span v-safe-html="formatSan(move.white.san)"></span>
                          <span
                            v-if="move.white.undoneMoves.length > 0"
                            class="undone-move-badge"
                            :title="`Coup(s) repris : ${move.white.undoneMoves.join(', ')}`"
                          >↺</span>
                          <span
                            v-if="judgementsMap.get(move.white.ply)"
                            :class="['judgement-badge', judgementConfig[judgementsMap.get(move.white.ply)!].class]"
                          >{{ judgementConfig[judgementsMap.get(move.white.ply)!].symbol }}</span>
                        </span>
                        <span 
                          v-if="move.black"
                          :class="['move-san', { 'active-move': move.black.ply === activePly }]"
                          @click="viewPly(move.black.ply)"
                        >
                          <span v-safe-html="formatSan(move.black.san)"></span>
                          <span
                            v-if="move.black.undoneMoves.length > 0"
                            class="undone-move-badge"
                            :title="`Coup(s) repris : ${move.black.undoneMoves.join(', ')}`"
                          >↺</span>
                          <span
                            v-if="judgementsMap.get(move.black.ply)"
                            :class="['judgement-badge', judgementConfig[judgementsMap.get(move.black.ply)!].class]"
                          >{{ judgementConfig[judgementsMap.get(move.black.ply)!].symbol }}</span>
                        </span>
                        <span v-else class="move-san empty"></span>
                      </div>
                      <!-- Cellules fantômes pour garder l'alignement sur la dernière ligne -->
                      <div 
                        v-for="i in (movesPerRow - row.length)" 
                        :key="'empty-' + i" 
                        class="move-group empty-group"
                      ></div>
                    </div>
                    <div v-if="historyMoves.length === 0" class="status-placeholder">
                      Aucun coup à analyser.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  isLearningLandscapeViewport,
  isLearningTabletOrDesktopViewport,
} from '@/composables/learning/play/useBoardOrientation';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonGrid,
  IonRow,
  IonCol,
  IonButton,
  IonIcon,
  IonProgressBar,
  onIonViewWillLeave
} from '@ionic/vue';
import { 
  playBackOutline, 
  chevronBackOutline, 
  chevronForwardOutline, 
  playForwardOutline,
  playOutline,
  pauseOutline,
  bulbOutline,
  ribbonOutline,
  informationCircleOutline,
  closeOutline,
  copyOutline
} from 'ionicons/icons';
import { ref, onMounted, onUnmounted, reactive, watch, computed, nextTick } from 'vue';
import { Chessboard } from '@/components/shared/Chessboard';
import { useFeedback } from '@/composables/core/useFeedback';
import { useLearningNavigation } from '@/composables/learning/useLearningNavigation';
import { formatExportPgn } from '@/utils/chess/pgnExport';
import type {
  BoardCore,
  StockfishConfig,
  StockfishEvaluation,
  StockfishHint,
  EngineStatus,
  GameReviewReport,
  MoveJudgement,
  MoveAnalysisReport,
  DrawShape
} from 'eg-chessboard';
import {
  getStockfishUrls,
  formatEvaluationScore,
  computeEvalBarPercentage,
  normalizeCastlingMoves
} from '@/utils/chess/stockfish';
import { useChessStore } from '@/stores/chess';

export interface HistoryMoveEntry {
  san: string;
  ply: number;
  undoneMoves: string[];
}

export interface HistoryMoveItem {
  number: number;
  white: HistoryMoveEntry;
  black: HistoryMoveEntry | null;
}

const { hubPath: backDefaultHref } = useLearningNavigation();
const chessStore = useChessStore();
const { showSuccess, showError } = useFeedback();
let boardApi: BoardCore | null = null;

const copyPgn = async () => {
  try {
    const rawPgn = (boardApi ? boardApi.getPgn() : '') || chessStore.currentPgn || '';
    if (!rawPgn) {
      void showError('Aucun PGN disponible pour cette partie.');
      return;
    }
    const fullPgn = formatExportPgn({
      pgn: rawPgn,
      result: chessStore.gameResult || undefined,
      takebacks: chessStore.oupsCount,
      hints: chessStore.helpCount
    });

    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(fullPgn);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = fullPgn;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    void showSuccess('PGN copié dans le presse-papier !');
  } catch (err) {
    void showError('Échec de la copie du PGN.');
  }
};
const isReady = ref(false);
const boardKey = ref(0);
const currentPly = ref(0);
const selectedReviewPly = ref<number | null>(null);
const isViewingBeforeMove = ref(true);
const totalPlyCount = ref(0);
const historyMoves = ref<HistoryMoveItem[]>([]);
const undoneMovesMap = ref<Map<number, string[]>>(new Map());
const historyScrollContainer = ref<HTMLElement | null>(null);

const activePly = computed(() => {
  if (selectedReviewPly.value !== null) {
    return selectedReviewPly.value;
  }
  return currentPly.value;
});

const activeUndoneMoves = computed(() => {
  return undoneMovesMap.value.get(activePly.value) || [];
});

const isLandscape = ref(isLearningLandscapeViewport());
const isDesktop = ref(isLearningTabletOrDesktopViewport());
let resizeTimeout: ReturnType<typeof setTimeout> | null = null;

const updateOrientation = () => {
  if (resizeTimeout) clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    isLandscape.value = isLearningLandscapeViewport();
    isDesktop.value = isLearningTabletOrDesktopViewport();
    boardApi?.redraw(true);
  }, 150);
};

const boardConfig = reactive({
  coordinates: true,
  orientation: chessStore.orientation,
  viewOnly: true,
});

const isLiveAnalysis = ref(false);
const currentEvaluation = ref<StockfishEvaluation | null>(null);
const engineStatus = ref<EngineStatus>('uninitialized');
const isReviewing = ref(false);
const reviewProgress = ref(0);
const gameReviewReport = ref<GameReviewReport | null>(null);

const engineStatusLabel = computed(() => {
  switch (engineStatus.value) {
    case 'ready':
      return 'Moteur prêt';
    case 'searching':
      return 'En réflexion...';
    case 'loading':
      return 'Chargement IA...';
    case 'stopping':
      return 'Arrêt en cours...';
    case 'error':
      return 'Erreur moteur';
    case 'uninitialized':
    default:
      return 'Moteur inactif';
  }
});

const hintFeedbackMessage = ref<string | null>(null);
let hintFeedbackTimer: ReturnType<typeof setTimeout> | null = null;

const evalBarPercent = computed(() => {
  if (!currentEvaluation.value) return 50;
  const ev = currentEvaluation.value;
  if (typeof ev.winChancePercentage === 'number') {
    return ev.winChancePercentage;
  }
  const turn = boardApi ? boardApi.getTurnColor() : 'white';
  return computeEvalBarPercentage(turn, ev.scoreType, ev.scoreValue, ev.wdl);
});

const analysisStockfishConfig = computed<StockfishConfig>(() => {
  const urls = getStockfishUrls();
  return {
    whiteMode: 'disabled',
    blackMode: 'disabled',
    multiPv: 1,
    hintMaxScoreDiffCp: 50,
    drawHintArrows: true,
    showWdl: true,
    workerUrl: urls.workerUrl,
    wasmUrl: urls.wasmUrl,
  };
});

const judgementsMap = computed(() => {
  const map = new Map<number, MoveJudgement>();
  if (gameReviewReport.value?.moves) {
    for (const m of gameReviewReport.value.moves) {
      map.set(m.ply, m.judgement);
    }
  }
  return map;
});

const reviewSummaryCounts = computed(() => {
  const counts: Record<MoveJudgement, number> = {
    brilliant: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
    missed_win: 0,
  };
  if (gameReviewReport.value?.summary) {
    const { white, black } = gameReviewReport.value.summary;
    for (const key of Object.keys(counts) as MoveJudgement[]) {
      counts[key] = (white[key] || 0) + (black[key] || 0);
    }
  }
  return counts;
});

const judgementConfig: Record<MoveJudgement, { symbol: string; class: string; label: string; brush: string }> = {
  brilliant: { symbol: '!!', class: 'judgement-brilliant', label: 'Brillant', brush: 'blue' },
  best: { symbol: '★', class: 'judgement-best', label: 'Meilleur coup', brush: 'green' },
  excellent: { symbol: '✓', class: 'judgement-excellent', label: 'Excellent', brush: 'green' },
  good: { symbol: '•', class: 'judgement-good', label: 'Bon coup', brush: 'blue' },
  inaccuracy: { symbol: '?!', class: 'judgement-inaccuracy', label: 'Imprécision', brush: 'yellow' },
  mistake: { symbol: '?', class: 'judgement-mistake', label: 'Erreur', brush: 'yellow' },
  blunder: { symbol: '??', class: 'judgement-blunder', label: 'Gaffe', brush: 'red' },
  missed_win: { symbol: '✗', class: 'judgement-missed-win', label: 'Gain manqué', brush: 'red' },
};

const selectedMoveAnalysis = computed<MoveAnalysisReport | null>(() => {
  if (!gameReviewReport.value?.moves || selectedReviewPly.value === null || selectedReviewPly.value === 0) {
    return null;
  }
  return gameReviewReport.value.moves.find(m => m.ply === selectedReviewPly.value) || null;
});

const selectedMoveLabel = computed(() => {
  if (!selectedMoveAnalysis.value) return '';
  const m = selectedMoveAnalysis.value;
  const moveNumber = Math.ceil(m.ply / 2);
  const isWhite = m.ply % 2 === 1;
  return isWhite ? `${moveNumber}. ${m.san}` : `${moveNumber}... ${m.san}`;
});

/**
 * Formate un coup SAN avec symbole de pièce agrandi
 */
const formatSan = (san: string) => {
  const symbols: Record<string, string> = {
    'K': '♚', 'Q': '♛', 'R': '♜', 'B': '♝', 'N': '♞'
  };
  return san.replace(/([KQRBN])/g, (match) => `<span class="chess-piece-symbol">${symbols[match]}</span>`);
};

/**
 * Extrait les sous-variantes (coups repris) enregistrées à un demi-coup donné.
 */
const getUndoneMovesAtPly = (ply: number): string[] => {
  if (!boardApi || typeof boardApi.getVariationsAtPly !== 'function') {
    return [];
  }
  try {
    const variations = boardApi.getVariationsAtPly(ply);
    if (!Array.isArray(variations) || variations.length <= 1) {
      return [];
    }
    return variations
      .filter(v => !v.isMainline && v.san)
      .map(v => v.san);
  } catch {
    return [];
  }
};

/**
 * Organise l'historique brut en liste structurée
 */
const updateMoveHistory = () => {
  if (!boardApi) return;
  const rawHistory = boardApi.getHistory();
  const getSan = (item: string | { san: string }): string =>
    typeof item === 'string' ? item : item.san;
  const moves: HistoryMoveItem[] = [];
  const nextUndoneMap = new Map<number, string[]>();
  for (let i = 0; i < rawHistory.length; i += 2) {
    const whiteMove = rawHistory[i];
    const blackMove = rawHistory[i + 1];
    const whitePly = i + 1;
    const whiteUndone = getUndoneMovesAtPly(whitePly);
    if (whiteUndone.length > 0) {
      nextUndoneMap.set(whitePly, whiteUndone);
    }
    let blackEntry: HistoryMoveEntry | null = null;
    if (blackMove) {
      const blackPly = i + 2;
      const blackUndone = getUndoneMovesAtPly(blackPly);
      if (blackUndone.length > 0) {
        nextUndoneMap.set(blackPly, blackUndone);
      }
      blackEntry = {
        san: getSan(blackMove),
        ply: blackPly,
        undoneMoves: blackUndone
      };
    }
    moves.push({
      number: Math.floor(i / 2) + 1,
      white: {
        san: getSan(whiteMove),
        ply: whitePly,
        undoneMoves: whiteUndone
      },
      black: blackEntry
    });
  }
  undoneMovesMap.value = nextUndoneMap;
  historyMoves.value = moves;
};

/**
 * Nombre de colonnes (tours) par ligne
 */
const movesPerRow = computed(() => (isLandscape.value || isDesktop.value) ? 2 : 3);

/**
 * Groupe les coups pour l'affichage en tableau (économise de l'espace vertical)
 */
const groupedHistory = computed(() => {
  const groups = [];
  for (let i = 0; i < historyMoves.value.length; i += movesPerRow.value) {
    groups.push(historyMoves.value.slice(i, i + movesPerRow.value));
  }
  return groups;
});

/**
 * Scroll automatique du conteneur d'historique lors du changement de coup
 */
watch(activePly, () => {
  setTimeout(() => {
    if (historyScrollContainer.value) {
      const activeEl = historyScrollContainer.value.querySelector('.active-move') as HTMLElement;
      if (activeEl) {
        const container = historyScrollContainer.value;
        const containerRect = container.getBoundingClientRect();
        const activeRect = activeEl.getBoundingClientRect();
        const relativeTop = activeRect.top - containerRect.top + container.scrollTop;
        const topPos = relativeTop - (container.clientHeight / 2) + (activeRect.height / 2);
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ top: topPos, behavior: 'smooth' });
        } else {
          container.scrollTop = topPos;
        }
      }
    }
  }, 100);
});

/**
 * Met à jour les informations d'affichage réactives
 */
const refreshDisplay = () => {
  if (boardApi) {
    const rawHistory = boardApi.getHistory();
    totalPlyCount.value = rawHistory ? rawHistory.length : 0;
    const historyState = boardApi.getHistoryViewerState();
    currentPly.value = (historyState && historyState.isEnabled && historyState.plyViewing !== undefined)
      ? historyState.plyViewing
      : totalPlyCount.value;
    updateMoveHistory();
  }
};

/**
 * Met à jour l'affichage de l'échiquier et les flèches en mode Bilan
 */
const updateReviewBoardDisplay = () => {
  if (!boardApi || selectedReviewPly.value === null || !gameReviewReport.value) return;
  const ply = selectedReviewPly.value;
  if (ply === 0) {
    boardApi.hideMoves();
    boardApi.viewStart();
    refreshDisplay();
    return;
  }

  const analysis = selectedMoveAnalysis.value;
  if (isViewingBeforeMove.value) {
    if (ply === 1) {
      boardApi.viewStart();
    } else {
      boardApi.viewHistory(ply - 1);
    }
    // Nettoyer les glyphes pour que le badge du coup précédent n'apparaisse pas avant le coup analysé
    boardApi.clearGlyphs();

    if (analysis && analysis.uci && analysis.uci.length >= 4) {
      const playedBrush = judgementConfig[analysis.judgement]?.brush || 'yellow';
      const playedFrom = analysis.uci.substring(0, 2);
      const playedTo = analysis.uci.substring(2, 4);
      const shapes: DrawShape[] = [];

      const bestUci = analysis.bestMoveUci;
      if (bestUci && bestUci.length >= 4 && bestUci !== analysis.uci) {
        // Flèche du coup joué avec la couleur de son jugement
        shapes.push({
          orig: playedFrom,
          dest: playedTo,
          brush: playedBrush,
        } as DrawShape);
        // Flèche du meilleur coup en vert
        shapes.push({
          orig: bestUci.substring(0, 2),
          dest: bestUci.substring(2, 4),
          brush: 'green',
        } as DrawShape);
      } else {
        // Coup parfait ou meilleur coup
        shapes.push({
          orig: playedFrom,
          dest: playedTo,
          brush: 'green',
        } as DrawShape);
      }
      boardApi.setShapes(shapes);
    } else {
      boardApi.hideMoves();
    }
  } else {
    // Affichage après coup : voir la position résultante
    boardApi.hideMoves();
    boardApi.viewHistory(ply);
  }
  refreshDisplay();
};

const selectPlyForReview = (ply: number) => {
  selectedReviewPly.value = ply;
  isViewingBeforeMove.value = true;
  hintFeedbackMessage.value = null;
  updateReviewBoardDisplay();
};

const toggleBeforeAfter = (before: boolean) => {
  if (isViewingBeforeMove.value === before) return;
  isViewingBeforeMove.value = before;
  updateReviewBoardDisplay();
};

const closeReviewReport = () => {
  gameReviewReport.value = null;
  selectedReviewPly.value = null;
  boardApi?.hideMoves();
  boardApi?.clearGlyphs();
  refreshDisplay();
};

const viewPly = (ply: number) => {
  hintFeedbackMessage.value = null;
  if (gameReviewReport.value && !isReviewing.value) {
    selectPlyForReview(ply);
  } else {
    selectedReviewPly.value = null;
    boardApi?.hideMoves();
    boardApi?.viewHistory(ply);
    refreshDisplay();
  }
};

const handleBoardCreated = (api: BoardCore) => {
  boardApi = api;
  if (chessStore.currentPgn) {
    boardApi.loadPgn(chessStore.currentPgn);
    normalizeCastlingMoves(boardApi);
  }
  if (currentPly.value > 0) {
    boardApi.viewHistory(currentPly.value);
  }
  refreshDisplay();
};

/**
 * Nécessaire pour mettre à jour lors de la navigation
 */
const handleMove = () => {
  if (boardApi) {
    normalizeCastlingMoves(boardApi);
  }
  refreshDisplay();
};

const viewFirst = () => { 
  hintFeedbackMessage.value = null;
  if (gameReviewReport.value && !isReviewing.value) {
    selectPlyForReview(0);
  } else {
    selectedReviewPly.value = null;
    boardApi?.hideMoves();
    boardApi?.viewStart(); 
    refreshDisplay();
  }
};

const viewPrev = () => { 
  hintFeedbackMessage.value = null;
  if (gameReviewReport.value && !isReviewing.value) {
    const current = selectedReviewPly.value ?? totalPlyCount.value;
    if (current > 0) {
      selectPlyForReview(current - 1);
    }
  } else {
    selectedReviewPly.value = null;
    boardApi?.hideMoves();
    boardApi?.viewPrevious(); 
    refreshDisplay();
  }
};

const viewNext = () => { 
  hintFeedbackMessage.value = null;
  if (gameReviewReport.value && !isReviewing.value) {
    const current = selectedReviewPly.value ?? 0;
    if (current < totalPlyCount.value) {
      selectPlyForReview(current + 1);
    }
  } else {
    selectedReviewPly.value = null;
    boardApi?.hideMoves();
    boardApi?.viewNext(); 
    refreshDisplay();
  }
};

const viewLast = () => { 
  hintFeedbackMessage.value = null;
  if (gameReviewReport.value && !isReviewing.value) {
    selectPlyForReview(totalPlyCount.value);
  } else {
    selectedReviewPly.value = null;
    boardApi?.hideMoves();
    boardApi?.viewHistory(totalPlyCount.value); 
    refreshDisplay();
  }
};

const toggleLiveAnalysis = () => {
  if (!boardApi) return;
  normalizeCastlingMoves(boardApi);
  isLiveAnalysis.value = !isLiveAnalysis.value;
  if (isLiveAnalysis.value) {
    boardApi.startLiveAnalysis();
  } else {
    boardApi.stopLiveAnalysis();
    boardApi.hideMoves();
    currentEvaluation.value = null;
  }
  nextTick(() => {
    boardApi?.redraw(true);
    setTimeout(() => {
      boardApi?.redraw(true);
      window.dispatchEvent(new Event('resize'));
    }, 50);
  });
};

const requestHint = () => {
  if (!boardApi) return;
  normalizeCastlingMoves(boardApi);

  // Si un bilan est actif sur un coup, fournir immédiatement le meilleur coup identifié par le bilan
  if (gameReviewReport.value && !isReviewing.value && selectedMoveAnalysis.value) {
    const analysis = selectedMoveAnalysis.value;
    if (analysis.bestMoveSan && analysis.bestMoveUci) {
      const from = analysis.bestMoveUci.substring(0, 2);
      const to = analysis.bestMoveUci.substring(2, 4);
      hintFeedbackMessage.value = `Conseil Bilan : le meilleur coup était ${analysis.bestMoveSan} (${from.toUpperCase()} ➔ ${to.toUpperCase()})`;
      if (!isViewingBeforeMove.value) {
        toggleBeforeAfter(true);
      } else {
        updateReviewBoardDisplay();
      }
      if (hintFeedbackTimer) clearTimeout(hintFeedbackTimer);
      hintFeedbackTimer = setTimeout(() => {
        hintFeedbackMessage.value = null;
      }, 5000);
      return;
    }
  }

  if (currentPly.value === totalPlyCount.value && totalPlyCount.value > 0 && boardApi.getIsGameOver()) {
    hintFeedbackMessage.value = 'Partie terminée sur cette position. Revenez en arrière pour demander un conseil.';
    if (hintFeedbackTimer) clearTimeout(hintFeedbackTimer);
    hintFeedbackTimer = setTimeout(() => {
      hintFeedbackMessage.value = null;
    }, 4000);
    return;
  }
  hintFeedbackMessage.value = 'Recherche du meilleur coup en cours...';
  if (hintFeedbackTimer) clearTimeout(hintFeedbackTimer);
  hintFeedbackTimer = setTimeout(() => {
    if (hintFeedbackMessage.value === 'Recherche du meilleur coup en cours...') {
      hintFeedbackMessage.value = 'Le moteur n\'a pas retourné de coup dans le délai imparti. Réessayez ou naviguez vers un autre coup.';
      setTimeout(() => {
        hintFeedbackMessage.value = null;
      }, 4000);
    }
  }, 6000);
  void boardApi.requestHint({
    multiPv: 3,
    movetime: 1500,
    maxScoreDiffCp: 50,
    drawArrows: true,
  });
};

const handleStockfishHint = (bestMove: string, hints: StockfishHint[] = []) => {
  if (hintFeedbackTimer) clearTimeout(hintFeedbackTimer);
  const validHints = Array.isArray(hints) ? hints : [];
  if (boardApi && validHints.length > 0) {
    if (typeof boardApi.drawMoves === 'function') {
      boardApi.drawMoves(
        validHints.map((h) => ({ from: h.from, to: h.to, brush: h.brush })),
        true
      );
    } else {
      const first = validHints[0];
      boardApi.drawMove(first.from, first.to, first.brush || 'green');
    }
    const formattedList = validHints
      .map((h, idx) => {
        const rankNum = h.rank || idx + 1;
        const coords = `${h.from.toUpperCase()} ➔ ${h.to.toUpperCase()}`;
        const moveLabel = h.san ? `${h.san} (${coords})` : coords;
        return validHints.length > 1 ? `${rankNum}. ${moveLabel}` : moveLabel;
      })
      .join(' • ');
    hintFeedbackMessage.value = `Conseil Stockfish : ${formattedList}`;
    hintFeedbackTimer = setTimeout(() => {
      hintFeedbackMessage.value = null;
    }, 5000);
  } else if (boardApi && bestMove && bestMove.length >= 4) {
    const from = bestMove.substring(0, 2);
    const to = bestMove.substring(2, 4);
    boardApi.drawMove(from, to, 'green');
    hintFeedbackMessage.value = `Conseil Stockfish : ${from.toUpperCase()} ➔ ${to.toUpperCase()}`;
    hintFeedbackTimer = setTimeout(() => {
      hintFeedbackMessage.value = null;
    }, 5000);
  } else {
    hintFeedbackMessage.value = 'Aucun coup évident trouvé sur cette position.';
    hintFeedbackTimer = setTimeout(() => {
      hintFeedbackMessage.value = null;
    }, 3000);
  }
};

const handleEvaluation = (evaluation: StockfishEvaluation) => {
  currentEvaluation.value = evaluation;
  // Lors de l'analyse en continu, afficher le meilleur coup calculé pour la position visualisée
  if (isLiveAnalysis.value && boardApi && evaluation.bestMove && evaluation.bestMove.length >= 4) {
    if (selectedReviewPly.value !== null && isViewingBeforeMove.value) {
      updateReviewBoardDisplay();
    } else {
      const from = evaluation.bestMove.substring(0, 2);
      const to = evaluation.bestMove.substring(2, 4);
      boardApi.drawMove(from, to, 'green');
    }
  }
};

const recoverEngine = () => {
  if (isReviewing.value) {
    cancelReview();
  }
  boardKey.value++;
};

const handleEngineStatus = (status: EngineStatus) => {
  engineStatus.value = status;
  if (status === 'error') {
    if (isReviewing.value) {
      hintFeedbackMessage.value = 'Le moteur Stockfish a été interrompu pendant le bilan. Réinitialisation en cours...';
      cancelReview();
      setTimeout(() => {
        recoverEngine();
      }, 1000);
    }
  }
};

let reviewAbortController: AbortController | null = null;

const cancelReview = () => {
  if (reviewAbortController) {
    reviewAbortController.abort();
    reviewAbortController = null;
  }
  boardApi?.cancelReview();
  boardApi?.clearGlyphs();
  isReviewing.value = false;
};

const toggleReview = async () => {
  if (isReviewing.value) {
    cancelReview();
    return;
  }
  await startReview();
};

const startReview = async () => {
  if (!boardApi || isReviewing.value) return;
  normalizeCastlingMoves(boardApi);
  isReviewing.value = true;
  reviewProgress.value = 0;
  reviewAbortController = new AbortController();

  try {
    const report = await boardApi.reviewGame({
      depth: 12,
      signal: reviewAbortController.signal,
      onProgress: (percent) => {
        reviewProgress.value = percent;
      }
    });
    if (isReviewing.value) {
      gameReviewReport.value = report;
      const firstMistake = report.moves.find(m => ['inaccuracy', 'mistake', 'blunder', 'missed_win'].includes(m.judgement));
      const targetPly = firstMistake ? firstMistake.ply : (report.moves.length > 0 ? 1 : 0);
      selectPlyForReview(targetPly);
    }
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
    if (isReviewing.value) {
      console.error('Erreur lors de la revue de partie:', err);
    }
  } finally {
    isReviewing.value = false;
    reviewAbortController = null;
  }
};

onMounted(() => {
  window.addEventListener('resize', updateOrientation);
  isReady.value = true;
});

onUnmounted(() => {
  if (hintFeedbackTimer) {
    clearTimeout(hintFeedbackTimer);
  }
  if (boardApi) {
    if (isReviewing.value) {
      cancelReview();
    }
    if (isLiveAnalysis.value) {
      boardApi.stopLiveAnalysis();
    }
  }
  window.removeEventListener('resize', updateOrientation);
});

onIonViewWillLeave(() => {
  if (hintFeedbackTimer) {
    clearTimeout(hintFeedbackTimer);
  }
  if (boardApi) {
    if (isReviewing.value) {
      cancelReview();
    }
    if (isLiveAnalysis.value) {
      boardApi.stopLiveAnalysis();
      isLiveAnalysis.value = false;
      currentEvaluation.value = null;
    }
  }
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
});
</script>
