<template>
  <ion-card
    v-if="images.length > 0"
    class="ion-no-margin ion-margin-bottom dame-panel piwigo-gallery"
  >
    <ion-card-header>
      <ion-card-title>
        <ion-icon :icon="imagesOutline" color="primary"></ion-icon>
        Photos ({{ images.length }})
      </ion-card-title>
    </ion-card-header>

    <ion-card-content>
      <div class="piwigo-gallery__grid">
        <button
          v-for="(image, index) in images"
          :key="image.id"
          type="button"
          class="piwigo-gallery__thumb"
          :aria-label="image.alt || `Ouvrir la photo ${index + 1}`"
          @click="openLightbox(index)"
        >
          <img
            :src="image.thumb_url"
            :alt="image.alt || `Photo ${index + 1}`"
            loading="lazy"
          />
        </button>
      </div>
    </ion-card-content>

    <ion-modal
      :is-open="activeIndex !== null"
      class="piwigo-lightbox-modal"
      @didDismiss="closeLightbox"
    >
      <ion-header>
        <ion-toolbar>
          <ion-title>{{ lightboxCounter }}</ion-title>
          <ion-buttons slot="end">
            <ion-button aria-label="Fermer la visionneuse" @click="closeLightbox">
              <ion-icon slot="icon-only" :icon="closeOutline"></ion-icon>
            </ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content class="piwigo-lightbox">
        <div v-if="activeImage" class="piwigo-lightbox__stage">
          <img
            :src="activeImage.full_url"
            :alt="activeImage.alt || `Photo ${(activeIndex ?? 0) + 1}`"
            class="piwigo-lightbox__image"
          />

          <p v-if="activeImage.alt" class="piwigo-lightbox__caption">
            {{ activeImage.alt }}
          </p>

          <div v-if="images.length > 1" class="piwigo-lightbox__controls">
            <ion-button
              fill="outline"
              size="small"
              :disabled="activeIndex === 0"
              aria-label="Photo précédente"
              @click="prevImage"
            >
              <ion-icon slot="start" :icon="chevronBackOutline"></ion-icon>
              Précédente
            </ion-button>

            <ion-button
              fill="outline"
              size="small"
              :disabled="activeIndex === images.length - 1"
              aria-label="Photo suivante"
              @click="nextImage"
            >
              Suivante
              <ion-icon slot="end" :icon="chevronForwardOutline"></ion-icon>
            </ion-button>
          </div>
        </div>
      </ion-content>
    </ion-modal>
  </ion-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar
} from '@ionic/vue';
import {
  chevronBackOutline,
  chevronForwardOutline,
  closeOutline,
  imagesOutline
} from 'ionicons/icons';
import { useQuery } from '@tanstack/vue-query';
import type { PiwigoGalleryImage, PiwigoPublicGalleryResponse } from 'dame-types';
import { safeFetch } from '@/utils/safeFetch';

const props = defineProps<{
  albumId: number;
}>();

const activeIndex = ref<number | null>(null);

const { data } = useQuery<PiwigoPublicGalleryResponse>({
  queryKey: computed(() => ['piwigo', 'public-album', props.albumId]),
  enabled: computed(() => props.albumId > 0),
  staleTime: 1000 * 60 * 15,
  queryFn: async () => {
    const apiUrl = import.meta.env.VITE_API_BASE_URL || '/wp-json';
    const response = await safeFetch(
      `${apiUrl}/eg-media/v1/public/piwigo/albums/${props.albumId}/images`
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as PiwigoPublicGalleryResponse;
  }
});

const images = computed<PiwigoGalleryImage[]>(() => data.value?.images ?? []);

const activeImage = computed<PiwigoGalleryImage | null>(() => {
  if (activeIndex.value === null) {
    return null;
  }
  return images.value[activeIndex.value] ?? null;
});

const lightboxCounter = computed(() => {
  if (activeIndex.value === null || images.value.length === 0) {
    return '';
  }
  return `${activeIndex.value + 1} / ${images.value.length}`;
});

const openLightbox = (index: number) => {
  if (index >= 0 && index < images.value.length) {
    activeIndex.value = index;
  }
};

const closeLightbox = () => {
  activeIndex.value = null;
};

const prevImage = () => {
  if (activeIndex.value !== null && activeIndex.value > 0) {
    activeIndex.value -= 1;
  }
};

const nextImage = () => {
  if (activeIndex.value !== null && activeIndex.value < images.value.length - 1) {
    activeIndex.value += 1;
  }
};

const handleKeydown = (event: KeyboardEvent) => {
  if (activeIndex.value === null) {
    return;
  }
  if (event.key === 'ArrowLeft') {
    prevImage();
  } else if (event.key === 'ArrowRight') {
    nextImage();
  } else if (event.key === 'Escape') {
    closeLightbox();
  }
};

watch(activeIndex, (value) => {
  if (value !== null) {
    window.addEventListener('keydown', handleKeydown);
  } else {
    window.removeEventListener('keydown', handleKeydown);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped>
.piwigo-gallery__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 8px;
}

.piwigo-gallery__thumb {
  appearance: none;
  border: 0;
  padding: 0;
  margin: 0;
  background: var(--ion-color-light, #f4f5f8);
  border-radius: 8px;
  overflow: hidden;
  aspect-ratio: 1 / 1;
  cursor: pointer;
}

.piwigo-gallery__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.piwigo-lightbox-modal {
  overscroll-behavior: contain;
}

.piwigo-lightbox__stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 16px;
  gap: 12px;
  overscroll-behavior: contain;
}

.piwigo-lightbox__image {
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 8px;
}

.piwigo-lightbox__caption {
  margin: 0;
  text-align: center;
  font-size: 0.9rem;
  color: var(--ion-color-medium);
}

.piwigo-lightbox__controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
</style>
