<template>
  <MemberAvatarModal
    :is-open="isOpen"
    :member-id="activeMemberId"
    :display-name="activeFirstName"
    :initial-avatar="sessionStore.activeProfile?.avatar ?? null"
    :saving="isSaving"
    :informal="true"
    @update:is-open="emit('update:isOpen', $event)"
    @save="handleSave"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useEeaSessionStore } from '@/stores/eeaSession';
import type { MemberAvatarConfig } from '@/utils/eeaProfileUtils';
import MemberAvatarModal from '@/components/shared/Avatar/MemberAvatarModal.vue';

defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  'update:isOpen': [value: boolean];
}>();

const sessionStore = useEeaSessionStore();
const isSaving = ref(false);

const activeMemberId = computed(
  () => sessionStore.activeProfile?.memberId ?? 0
);
const activeFirstName = computed(
  () =>
    sessionStore.activeProfile?.prenom ||
    sessionStore.activeProfile?.displayName ||
    ''
);

const handleSave = async (avatar: MemberAvatarConfig) => {
  isSaving.value = true;
  try {
    await sessionStore.updateActiveProfileAvatar(avatar);
    emit('update:isOpen', false);
  } finally {
    isSaving.value = false;
  }
};
</script>
