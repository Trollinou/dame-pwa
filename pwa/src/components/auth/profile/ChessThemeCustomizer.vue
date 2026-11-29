<template>
  <div class="dame-panel chess-theme-customizer">
    <div class="customizer-header" @click="toggleExpand" role="button" tabindex="0">
      <div class="header-title">
        <ion-icon :icon="colorPaletteOutline" color="primary" class="header-icon"></ion-icon>
        <div class="header-text">
          <div class="header-title-row">
            <h3>Personnalisation de l'Échiquier</h3>
            <ion-icon 
              :icon="chevronDownOutline" 
              class="chevron-icon" 
              :class="{ 'is-rotated': isExpanded }"
            ></ion-icon>
          </div>
          <p v-if="!isExpanded" class="summary-text">
            Style actif : <span class="summary-pill">{{ currentPieceLabel }}</span> &bull; <span class="summary-pill">{{ currentThemeLabel }}</span>
          </p>
          <p v-else>Faites tourner les rouleaux pour choisir les pièces et le fond du plateau.</p>
        </div>
      </div>
    </div>

    <!-- CONTENU DÉPLIABLE -->
    <div v-show="isExpanded" class="customizer-body">
      <!-- DOUBLE ROULEAU INLINE COMPACT (CÔTE À CÔTE SANS MODALE) -->
      <div class="wheel-picker-wrapper">
        <!-- En-têtes de colonnes -->
        <div class="wheel-headers">
          <div class="wheel-header-item">
            <span class="badge-num">1</span>
            <span>Pièces</span>
          </div>
          <div class="wheel-header-item">
            <span class="badge-num">2</span>
            <span>Fond</span>
          </div>
        </div>

        <!-- Corps des 2 rouleaux -->
        <div class="wheel-columns-container">
          <!-- Barre de sélection centrale commune -->
          <div class="wheel-highlight-lens"></div>

          <!-- Rouleau 1 : Pièces -->
          <div 
            ref="pieceScrollEl"
            class="wheel-scroll-col"
            @scroll="onWheelScroll('piece')"
            @wheel.prevent="onMouseWheel('piece', $event)"
          >
            <div class="wheel-padding-top"></div>
            <div
              v-for="(option, index) in pieceOptions"
              :key="option.id"
              class="wheel-item"
              :class="{ 'is-active': stagedPieceSet === option.id }"
              @click="selectWheelIndex('piece', index)"
            >
              {{ option.label }}
            </div>
            <div class="wheel-padding-bottom"></div>
          </div>

          <div class="wheel-divider"></div>

          <!-- Rouleau 2 : Fond -->
          <div 
            ref="themeScrollEl"
            class="wheel-scroll-col"
            @scroll="onWheelScroll('theme')"
            @wheel.prevent="onMouseWheel('theme', $event)"
          >
            <div class="wheel-padding-top"></div>
            <div
              v-for="(option, index) in themeOptions"
              :key="option.id"
              class="wheel-item"
              :class="{ 'is-active': stagedBoardTheme === option.id }"
              @click="selectWheelIndex('theme', index)"
            >
              {{ option.label }}
            </div>
            <div class="wheel-padding-bottom"></div>
          </div>
        </div>
      </div>

      <!-- ÉCHIQUIER DE PRÉVISUALISATION DIRECTEMENT DESSOUS -->
      <div v-if="isExpanded" class="preview-container">
        <div class="board-wrapper">
          <Chessboard
            :key="`${stagedPieceSet}-${stagedBoardTheme}`"
            :piece-set="stagedPieceSet"
            :board-theme="stagedBoardTheme"
            :view-only="true"
            fit-container
          />
        </div>
      </div>

      <!-- ACTIONS DE VALIDATION & RÉINITIALISATION -->
      <div class="actions-section">
        <ion-button 
          expand="block" 
          color="primary" 
          fill="solid"
          class="dame-btn-large"
          :disabled="isSaving"
          @click="handleSavePreferences"
        >
          <ion-icon slot="start" :icon="checkmarkCircleOutline"></ion-icon>
          {{ isSaved ? 'Préférences enregistrées !' : 'Enregistrer mon style d\'échiquier' }}
        </ion-button>

        <div class="secondary-actions-row">
          <ion-button 
            expand="block" 
            fill="clear" 
            size="small" 
            color="medium"
            @click="handleResetDefaults"
          >
            <ion-icon slot="start" :icon="refreshOutline"></ion-icon>
            Rétablir les valeurs par défaut (CBurnett & Brown)
          </ion-button>
        </div>
      </div>
    </div>

    <!-- Toast Ionic de confirmation -->
    <ion-toast
      :is-open="showToast"
      message="Votre style d'échiquier a été enregistré avec succès !"
      :duration="2500"
      color="success"
      @did-dismiss="showToast = false"
    ></ion-toast>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, defineAsyncComponent } from 'vue';
import { 
  IonButton, 
  IonIcon, 
  IonToast 
} from '@ionic/vue';
import { 
  colorPaletteOutline, 
  checkmarkCircleOutline, 
  refreshOutline,
  chevronDownOutline
} from 'ionicons/icons';
import type { PieceSet, BoardTheme } from 'eg-chessboard';
import { preloadAllPieceSets } from '@/composables/core/useChessThemeLoader';

const Chessboard = defineAsyncComponent(() => import('@/components/shared/Chessboard/Chessboard.vue'));
import { 
  useChessPreferencesStore, 
  AVAILABLE_PIECE_SET_OPTIONS, 
  AVAILABLE_BOARD_THEME_OPTIONS,
  type PieceSetOption,
  type BoardThemeOption 
} from '@/stores/chessPreferences';

const chessPreferences = useChessPreferencesStore();

const isDesktopViewport = () => typeof window !== 'undefined' && window.innerWidth >= 992;
const isExpanded = ref(isDesktopViewport());

const currentPieceLabel = computed(() => {
  return pieceOptions.find(p => p.id === (chessPreferences.pieceSet || 'cburnett'))?.label || 'CBurnett';
});

const currentThemeLabel = computed(() => {
  return themeOptions.find(t => t.id === (chessPreferences.boardTheme || 'brown'))?.label || 'Bois Classique';
});

const toggleExpand = () => {
  isExpanded.value = !isExpanded.value;
  if (isExpanded.value) {
    preloadAllPieceSets();
    nextTick(() => {
      const pieceIdx = pieceOptions.findIndex(p => p.id === stagedPieceSet.value);
      if (pieceIdx !== -1) scrollToPieceIndex(pieceIdx, false);

      const themeIdx = themeOptions.findIndex(t => t.id === stagedBoardTheme.value);
      if (themeIdx !== -1) scrollToThemeIndex(themeIdx, false);
    });
  }
};

const pieceOptions: PieceSetOption[] = AVAILABLE_PIECE_SET_OPTIONS;
const themeOptions: BoardThemeOption[] = AVAILABLE_BOARD_THEME_OPTIONS;

const ITEM_HEIGHT = 36; // Hauteur exacte d'un élément de rouleau en px

const pieceScrollEl = ref<HTMLElement | null>(null);
const themeScrollEl = ref<HTMLElement | null>(null);

// Valeurs en cours de sélection
const stagedPieceSet = ref<PieceSet>(chessPreferences.pieceSet || 'cburnett');
const stagedBoardTheme = ref<BoardTheme>(chessPreferences.boardTheme || 'brown');

type WheelKind = 'piece' | 'theme';

const scrollToWheelIndex = (kind: WheelKind, index: number, smooth = true) => {
  const el = kind === 'piece' ? pieceScrollEl.value : themeScrollEl.value;
  if (!el) return;
  el.scrollTo({
    top: index * ITEM_HEIGHT,
    behavior: smooth ? 'smooth' : 'auto'
  });
};

const scrollToPieceIndex = (index: number, smooth = true) => scrollToWheelIndex('piece', index, smooth);
const scrollToThemeIndex = (index: number, smooth = true) => scrollToWheelIndex('theme', index, smooth);

const wheelState: Record<WheelKind, {
  scrollTimeout: ReturnType<typeof setTimeout> | null;
  programmaticTimeout: ReturnType<typeof setTimeout> | null;
  isProgrammatic: boolean;
  wheelDelta: number;
  lastWheelStepAt: number;
}> = {
  piece: { scrollTimeout: null, programmaticTimeout: null, isProgrammatic: false, wheelDelta: 0, lastWheelStepAt: 0 },
  theme: { scrollTimeout: null, programmaticTimeout: null, isProgrammatic: false, wheelDelta: 0, lastWheelStepAt: 0 }
};

const selectWheelIndex = (kind: WheelKind, index: number, smooth = true) => {
  const state = wheelState[kind];
  if (kind === 'piece') {
    const clamped = Math.max(0, Math.min(pieceOptions.length - 1, index));
    const opt = pieceOptions[clamped];
    if (opt) stagedPieceSet.value = opt.id;
    index = clamped;
  } else {
    const clamped = Math.max(0, Math.min(themeOptions.length - 1, index));
    const opt = themeOptions[clamped];
    if (opt) stagedBoardTheme.value = opt.id;
    index = clamped;
  }

  if (state.scrollTimeout) clearTimeout(state.scrollTimeout);
  if (state.programmaticTimeout) clearTimeout(state.programmaticTimeout);
  state.isProgrammatic = true;
  scrollToWheelIndex(kind, index, smooth);
  state.programmaticTimeout = setTimeout(() => {
    state.isProgrammatic = false;
  }, 300);
};

const onWheelScroll = (kind: WheelKind) => {
  const el = kind === 'piece' ? pieceScrollEl.value : themeScrollEl.value;
  if (!el) return;
  const state = wheelState[kind];
  if (state.isProgrammatic) return;

  const rawIndex = Math.round(el.scrollTop / ITEM_HEIGHT);
  if (kind === 'piece') {
    const clamped = Math.max(0, Math.min(pieceOptions.length - 1, rawIndex));
    const opt = pieceOptions[clamped];
    if (opt && stagedPieceSet.value !== opt.id) {
      stagedPieceSet.value = opt.id;
    }
    if (state.scrollTimeout) clearTimeout(state.scrollTimeout);
    state.scrollTimeout = setTimeout(() => {
      scrollToWheelIndex('piece', clamped, true);
    }, 120);
  } else {
    const clamped = Math.max(0, Math.min(themeOptions.length - 1, rawIndex));
    const opt = themeOptions[clamped];
    if (opt && stagedBoardTheme.value !== opt.id) {
      stagedBoardTheme.value = opt.id;
    }
    if (state.scrollTimeout) clearTimeout(state.scrollTimeout);
    state.scrollTimeout = setTimeout(() => {
      scrollToWheelIndex('theme', clamped, true);
    }, 120);
  }
};

const onMouseWheel = (kind: WheelKind, event: WheelEvent) => {
  const state = wheelState[kind];
  const now = Date.now();
  if (now - state.lastWheelStepAt < 90) return;

  state.wheelDelta += event.deltaY;
  if (Math.abs(state.wheelDelta) < 20) return;

  const step = state.wheelDelta > 0 ? 1 : -1;
  state.wheelDelta = 0;
  state.lastWheelStepAt = now;

  const currentIdx = kind === 'piece'
    ? pieceOptions.findIndex(p => p.id === stagedPieceSet.value)
    : themeOptions.findIndex(t => t.id === stagedBoardTheme.value);

  selectWheelIndex(kind, Math.max(0, currentIdx) + step, true);
};

onMounted(() => {
  stagedPieceSet.value = chessPreferences.pieceSet || 'cburnett';
  stagedBoardTheme.value = chessPreferences.boardTheme || 'brown';

  if (isExpanded.value) {
    preloadAllPieceSets();
  }

  nextTick(() => {
    const pieceIdx = pieceOptions.findIndex(p => p.id === stagedPieceSet.value);
    if (pieceIdx !== -1) scrollToPieceIndex(pieceIdx, false);

    const themeIdx = themeOptions.findIndex(t => t.id === stagedBoardTheme.value);
    if (themeIdx !== -1) scrollToThemeIndex(themeIdx, false);
  });
});

// Enregistrement des préférences
const isSaving = ref(false);
const isSaved = ref(false);
const showToast = ref(false);

const handleSavePreferences = () => {
  isSaving.value = true;
  chessPreferences.savePreferences(stagedPieceSet.value, stagedBoardTheme.value);
  isSaving.value = false;
  isSaved.value = true;
  showToast.value = true;

  setTimeout(() => {
    isSaved.value = false;
  }, 3000);
};

const handleResetDefaults = () => {
  stagedPieceSet.value = 'cburnett';
  stagedBoardTheme.value = 'brown';
  scrollToPieceIndex(0, true);
  scrollToThemeIndex(0, true);
  chessPreferences.resetDefaults();
  showToast.value = true;
};
</script>
