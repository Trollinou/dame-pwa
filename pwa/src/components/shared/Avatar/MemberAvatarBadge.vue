<template>
  <div
    :class="[
      'eea-avatar-badge',
      `eea-avatar-badge--${size}`,
      `eea-avatar-bg--${resolved.bg_color}`,
      `piece-set-${resolved.piece_set}`,
    ]"
    aria-hidden="true"
  >
    <cg-board class="eea-avatar-piece-box">
      <piece :class="[resolved.piece, resolved.piece_color]"></piece>
    </cg-board>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { loadPieceSetStyle } from '@/composables/core/useChessThemeLoader';
import {
  resolveProfileAvatar,
  type MemberAvatarConfig,
} from '@/utils/eeaProfileUtils';

const props = withDefaults(
  defineProps<{
    avatar?: MemberAvatarConfig | null;
    memberId: number;
    size?: 'xs' | 'sm' | 'md' | 'lg';
  }>(),
  {
    avatar: null,
    size: 'md',
  }
);

const resolved = computed(() =>
  resolveProfileAvatar(props.avatar, props.memberId)
);

watch(
  () => resolved.value.piece_set,
  (pieceSet) => {
    void loadPieceSetStyle(pieceSet);
  },
  { immediate: true }
);
</script>
