<template>
  <ion-modal :is-open="isOpen" @didDismiss="handleDismiss">
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ modalTitle }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="closeModal">Annuler</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="eea-avatar-modal-body">
        <!-- Aperçu en direct -->
        <div class="eea-avatar-modal-preview">
          <MemberAvatarBadge
            :avatar="draft"
            :member-id="memberId"
            size="lg"
          />
          <div class="eea-avatar-modal-preview-name">{{ displayName }}</div>
        </div>

        <!-- Section 1 : Pièce -->
        <div class="eea-avatar-modal-section">
          <div class="eea-avatar-modal-section-header">
            <h3>{{ pieceSectionTitle }}</h3>
            <div class="eea-avatar-color-toggle" role="group" aria-label="Couleur de la pièce">
              <button
                type="button"
                :class="[
                  'eea-avatar-toggle-btn',
                  { 'is-active': draft.piece_color === 'white' },
                ]"
                @click="draft.piece_color = 'white'"
              >
                Blanc
              </button>
              <button
                type="button"
                :class="[
                  'eea-avatar-toggle-btn',
                  { 'is-active': draft.piece_color === 'black' },
                ]"
                @click="draft.piece_color = 'black'"
              >
                Noir
              </button>
            </div>
          </div>

          <div class="eea-avatar-piece-grid">
            <button
              v-for="opt in AVATAR_PIECE_OPTIONS"
              :key="opt.role"
              type="button"
              :class="[
                'eea-avatar-piece-option',
                `piece-set-${draft.piece_set}`,
                { 'is-active': draft.piece === opt.role },
              ]"
              @click="draft.piece = opt.role"
            >
              <cg-board class="eea-avatar-option-piece-box">
                <piece :class="[opt.role, draft.piece_color]"></piece>
              </cg-board>
              <span class="eea-avatar-piece-option-label">{{ opt.label }}</span>
            </button>
          </div>
        </div>

        <!-- Section 2 : Couleur de pastille -->
        <div class="eea-avatar-modal-section">
          <h3>{{ colorSectionTitle }}</h3>
          <div class="eea-avatar-swatch-grid">
            <button
              v-for="col in AVATAR_BG_COLOR_OPTIONS"
              :key="col.id"
              type="button"
              :aria-label="col.label"
              :title="col.label"
              :class="[
                'eea-avatar-swatch',
                `eea-avatar-bg--${col.id}`,
                { 'is-active': draft.bg_color === col.id },
              ]"
              @click="draft.bg_color = col.id"
            ></button>
          </div>
        </div>

        <!-- Section 3 : Style de pièces -->
        <div class="eea-avatar-modal-section">
          <h3>{{ setSectionTitle }}</h3>
          <div class="eea-avatar-set-grid">
            <button
              v-for="setOpt in AVAILABLE_PIECE_SET_OPTIONS"
              :key="setOpt.id"
              type="button"
              :class="[
                'eea-avatar-set-option',
                { 'is-active': draft.piece_set === setOpt.id },
              ]"
              @click="draft.piece_set = setOpt.id"
            >
              <MemberAvatarBadge
                :avatar="{ ...draft, piece_set: setOpt.id }"
                :member-id="memberId"
                size="sm"
              />
              <span class="eea-avatar-set-option-label">{{ setOpt.label }}</span>
            </button>
          </div>
        </div>

        <ion-button
          expand="block"
          color="primary"
          class="ion-margin-top"
          :disabled="saving"
          @click="handleSave"
        >
          {{ saveButtonLabel }}
        </ion-button>
      </div>
    </ion-content>
  </ion-modal>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
} from '@ionic/vue';
import { AVAILABLE_PIECE_SET_OPTIONS } from '@/stores/chessPreferences';
import { preloadAllPieceSets } from '@/composables/core/useChessThemeLoader';
import {
  AVATAR_BG_COLOR_OPTIONS,
  AVATAR_PIECE_OPTIONS,
  getDefaultAvatar,
  resolveProfileAvatar,
  type MemberAvatarConfig,
} from '@/utils/eeaProfileUtils';
import MemberAvatarBadge from '@/components/shared/Avatar/MemberAvatarBadge.vue';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    memberId: number;
    displayName: string;
    initialAvatar?: MemberAvatarConfig | null;
    saving?: boolean;
    informal?: boolean;
  }>(),
  {
    initialAvatar: null,
    saving: false,
    informal: true,
  }
);

const emit = defineEmits<{
  'update:isOpen': [value: boolean];
  save: [avatar: MemberAvatarConfig];
}>();

const modalTitle = computed(() =>
  props.informal ? 'Mon avatar' : "Personnaliser l'avatar"
);
const pieceSectionTitle = computed(() =>
  props.informal ? 'Ta pièce' : 'Votre pièce'
);
const colorSectionTitle = computed(() =>
  props.informal ? 'Ta couleur' : 'Votre couleur'
);
const setSectionTitle = computed(() =>
  props.informal ? 'Ton style de pièces' : 'Votre style de pièces'
);
const saveButtonLabel = computed(() =>
  props.informal ? 'Enregistrer mon avatar' : "Enregistrer l'avatar"
);

const draft = reactive<MemberAvatarConfig>(getDefaultAvatar(0));

const syncDraftFromProps = () => {
  const resolved = resolveProfileAvatar(props.initialAvatar, props.memberId);
  draft.piece = resolved.piece;
  draft.piece_color = resolved.piece_color;
  draft.piece_set = resolved.piece_set;
  draft.bg_color = resolved.bg_color;
};

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      syncDraftFromProps();
      void preloadAllPieceSets();
    }
  },
  { immediate: true }
);

const closeModal = () => {
  emit('update:isOpen', false);
};

const handleDismiss = () => {
  if (props.isOpen) {
    emit('update:isOpen', false);
  }
};

const handleSave = () => {
  emit('save', {
    piece: draft.piece,
    piece_color: draft.piece_color,
    piece_set: draft.piece_set,
    bg_color: draft.bg_color,
  });
};
</script>
