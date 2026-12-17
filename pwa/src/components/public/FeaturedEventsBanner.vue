<template>
  <section
    v-if="items.length > 0"
    class="featured-events-banner"
    aria-label="Événements à la une"
  >
    <div
      ref="trackRef"
      class="featured-events-banner__track"
      :class="{ 'is-carousel': items.length > 1 }"
      @scroll.passive="handleScroll"
    >
      <button
        v-for="(item, index) in items"
        :key="item.id"
        type="button"
        class="featured-events-banner__slide"
        :aria-label="item.banner_alt || item.title"
        @click="handleBannerClick(item)"
      >
        <img
          class="featured-events-banner__image"
          :src="item.banner_url"
          :alt="item.banner_alt || item.title"
          :width="item.banner_width > 0 ? item.banner_width : undefined"
          :height="item.banner_height > 0 ? item.banner_height : undefined"
          :loading="index === 0 ? 'eager' : 'lazy'"
        />
      </button>
    </div>

    <div
      v-if="items.length > 1"
      class="featured-events-banner__dots"
      role="tablist"
      aria-label="Pagination des bannières"
    >
      <button
        v-for="(item, index) in items"
        :key="`dot-${item.id}`"
        type="button"
        class="featured-events-banner__dot"
        :class="{ 'is-active': index === activeIndex }"
        :aria-label="item.title"
        :aria-current="index === activeIndex ? 'true' : undefined"
        @click="scrollToSlide(index)"
      ></button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
import type {
  DameFeaturedEventItem,
  DameFeaturedEventsResponse,
} from 'dame-types';
import { safeFetch } from '@/utils/safeFetch';
import { useIsTabletLandscape } from '@/composables/core/useIsTabletLandscape';

const router = useRouter();
const { isTabletLandscape } = useIsTabletLandscape();

const trackRef = ref<HTMLElement | null>(null);
const activeIndex = ref<number>(0);

const { data } = useQuery<DameFeaturedEventsResponse>({
  queryKey: ['featured-events'],
  staleTime: 5 * 60 * 1000,
  queryFn: async () => {
    const apiUrl = import.meta.env.VITE_API_BASE_URL;
    const response = await safeFetch(
      `${apiUrl}/dame/v1/featured-events`,
      {},
      4000
    );

    if (!response.ok) {
      throw new Error('Impossible de charger les bannières à la une.');
    }

    return (await response.json()) as DameFeaturedEventsResponse;
  },
});

const items = computed<DameFeaturedEventItem[]>(() => data.value?.items || []);

const handleScroll = (): void => {
  const el = trackRef.value;
  if (!el || el.clientWidth <= 0) {
    return;
  }
  const index = Math.round(el.scrollLeft / el.clientWidth);
  activeIndex.value = Math.max(0, Math.min(items.value.length - 1, index));
};

const scrollToSlide = (index: number): void => {
  const el = trackRef.value;
  if (!el) {
    return;
  }
  activeIndex.value = index;
  el.scrollTo({
    left: index * el.clientWidth,
    behavior: 'smooth',
  });
};

const handleBannerClick = (item: DameFeaturedEventItem): void => {
  if (item.target_type === 'wp_page') {
    if (item.target_post_id > 0) {
      router.push(`/page/${item.target_post_id}`);
      return;
    }
    if (item.target_url) {
      window.open(item.target_url, '_blank', 'noopener,noreferrer');
    }
    return;
  }

  if (item.target_post_id > 0) {
    if (isTabletLandscape.value) {
      router.push({
        path: '/tabs/agenda',
        query: { tab: 'agenda', id: String(item.target_post_id) },
      });
      return;
    }
    router.push(`/agenda/${item.target_post_id}`);
    return;
  }

  if (item.target_url) {
    window.open(item.target_url, '_blank', 'noopener,noreferrer');
  }
};
</script>

<style scoped>
.featured-events-banner {
  margin-bottom: 16px;
}

.featured-events-banner__track {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  border-radius: 12px;
  gap: 0;
}

.featured-events-banner__track::-webkit-scrollbar {
  display: none;
}

.featured-events-banner__slide {
  flex: 0 0 100%;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  scroll-snap-align: start;
  cursor: pointer;
  line-height: 0;
  border-radius: 12px;
  overflow: hidden;
}

.featured-events-banner__image {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
}

.featured-events-banner__dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 8px;
}

.featured-events-banner__dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--ion-color-medium-tint, #cbd5e1);
  cursor: pointer;
  transition: width 0.2s ease, background-color 0.2s ease;
}

.featured-events-banner__dot.is-active {
  width: 20px;
  background: var(--ion-color-primary, #3880ff);
}
</style>
