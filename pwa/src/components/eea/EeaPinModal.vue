<template>
  <ion-modal :is-open="isOpen" @didDismiss="handleCancel">
    <ion-header>
      <ion-toolbar>
        <ion-title>Code PIN Entraîneur</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="handleCancel">Fermer</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form class="eea-container" @submit.prevent="handleSubmit">
        <p>Saisis le code PIN entraîneur (4 à 6 chiffres) pour accéder à la synchronisation et aux réglages du poste.</p>

        <ion-item>
          <ion-input
            v-model="pinValue"
            label="Code PIN"
            label-placement="stacked"
            type="password"
            inputmode="numeric"
            :maxlength="6"
            :autocorrect="false"
            autocomplete="off"
            placeholder="••••"
          ></ion-input>
        </ion-item>

        <p v-if="errorMsg" class="eea-pin-error">{{ errorMsg }}</p>

        <ion-button
          expand="block"
          type="submit"
          color="primary"
          class="ion-margin-top"
          :disabled="isChecking || pinValue.length < 4"
        >
          {{ isChecking ? 'Vérification...' : 'Déverrouiller' }}
        </ion-button>
      </form>
    </ion-content>
  </ion-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonItem,
  IonInput,
} from '@ionic/vue';
import { useEeaSessionStore } from '@/stores/eeaSession';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:isOpen', value: boolean): void;
  (e: 'verified'): void;
}>();

const sessionStore = useEeaSessionStore();
const pinValue = ref('');
const errorMsg = ref('');
const isChecking = ref(false);

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      pinValue.value = '';
      errorMsg.value = '';
    }
  }
);

const handleCancel = () => {
  emit('update:isOpen', false);
};

const handleSubmit = async () => {
  if (pinValue.value.length < 4 || isChecking.value) {
    return;
  }
  isChecking.value = true;
  errorMsg.value = '';
  try {
    const valid = await sessionStore.verifyPin(pinValue.value);
    if (valid) {
      emit('update:isOpen', false);
      emit('verified');
    } else {
      errorMsg.value = 'Code PIN incorrect.';
    }
  } finally {
    isChecking.value = false;
  }
};
</script>
