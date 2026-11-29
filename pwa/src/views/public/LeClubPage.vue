<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>{{ pageTitle }}</ion-title>
        <ion-buttons slot="end">
          <ion-button
            v-if="hasUnreadInCurrentSegment"
            class="mark-read-btn"
            @click="markCurrentSegmentAsRead"
            title="Tout marquer comme lu"
            aria-label="Tout marquer comme lu"
          >
            <ion-icon slot="start" :icon="checkboxOutline"></ion-icon>
            Tout lu
          </ion-button>
        </ion-buttons>
      </ion-toolbar>

      <!-- Sous-navigation (Segment) -->
      <ion-toolbar>
        <ion-segment
          :value="selectedSegment"
          scrollable
          class="club-segment"
          @ionChange="onSegmentChange($event.detail.value as string, loadTabContent)"
        >
          <ion-segment-button value="actualites">
            <ion-label class="segment-label-wrapper">
              Actualités
              <ion-badge v-if="unreadStore.newsUnreadCount > 0" color="danger" class="segment-badge">
                {{ unreadStore.newsUnreadCount }}
              </ion-badge>
            </ion-label>
          </ion-segment-button>
          <ion-segment-button value="agenda">
            <ion-label>Agenda</ion-label>
          </ion-segment-button>
          <ion-segment-button value="tournois">
            <ion-label class="segment-label-wrapper">
              Tournois
              <ion-badge v-if="unreadStore.tournamentsUnreadCount > 0" color="danger" class="segment-badge">
                {{ unreadStore.tournamentsUnreadCount }}
              </ion-badge>
            </ion-label>
          </ion-segment-button>
          <ion-segment-button value="benevolat">
            <ion-label class="segment-label-wrapper">
              Bénévolat
              <ion-badge v-if="unreadStore.benevolatsUnreadCount > 0" color="danger" class="segment-badge">
                {{ unreadStore.benevolatsUnreadCount }}
              </ion-badge>
            </ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>

      <!-- Sous-barre Mode de vue Agenda (Liste / Calendrier) -->
      <ion-toolbar v-if="selectedSegment === 'agenda'">
        <ion-segment :value="agendaViewMode" @ionChange="changeAgendaViewMode($event.detail.value as 'list' | 'calendar')">
          <ion-segment-button value="list" layout="icon-start">
            <ion-icon :icon="listOutline"></ion-icon>
            <ion-label>Liste</ion-label>
          </ion-segment-button>
          <ion-segment-button value="calendar" layout="icon-start">
            <ion-icon :icon="calendarOutline"></ion-icon>
            <ion-label>Calendrier</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>

      <ion-toolbar v-if="selectedSegment !== 'agenda' || agendaViewMode === 'list'">
        <ion-searchbar
          v-model="searchQuery"
          :placeholder="searchPlaceholder"
          animated
        ></ion-searchbar>
      </ion-toolbar>

    </ion-header>

    <ion-content :fullscreen="true" ref="contentRef" class="ion-padding">
      <div class="safe-area-wrapper">
        <KeepAlive>
          <!-- ONGLET 0 : ACTUALITES -->
          <ActualitesSegmentView
            v-if="selectedSegment === 'actualites'"
            :search-query="searchQuery"
            :initial-selected-id="requestedNewsId"
            @go-to-news-detail="goToNewsDetail"
          />

          <!-- ONGLET 1 : AGENDA -->
          <AgendaSegmentView
            v-else-if="selectedSegment === 'agenda'"
            :view-mode="agendaViewMode"
            :search-query="searchQuery"
            :events="events"
            :is-loading="isLoading"
            :today-str="todayStr"
            :initial-selected-id="requestedAgendaId"
            @go-to-detail="goToDetail"
            @retry="agendaStore.fetchAgenda()"
          />

          <!-- ONGLET 2 : TOURNOIS -->
          <TournoisSegmentView
            v-else-if="selectedSegment === 'tournois'"
            :search-query="searchQuery"
            :tournament-error="tournamentError"
            @go-to-tournament-detail="goToTournamentDetail"
            @retry="fetchTournaments"
          />

          <!-- ONGLET 3 : BENEVOLAT -->
          <BenevolatSegmentView
            v-else-if="selectedSegment === 'benevolat'"
            :search-query="searchQuery"
            :today-str="todayStr"
            :initial-selected-id="requestedBenevolatId"
            @view-benevolat="viewBenevolat"
          />
        </KeepAlive>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch, defineAsyncComponent } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonIcon,
  IonBadge,
  IonButtons,
  IonButton,
  onIonViewWillEnter,
  onIonViewDidLeave
} from '@ionic/vue';
import { listOutline, calendarOutline, checkboxOutline } from 'ionicons/icons';
import { useRouter, useRoute } from 'vue-router';

import { useAgendaStore, type AgendaEvent } from '@/stores/agenda';
import { useTournamentStore } from '@/stores/tournament';
import { useBenevolatStore, type Benevolat } from '@/stores/benevolat';
import { useAuthStore } from '@/stores/auth';
import { useNewsStore } from '@/stores/news';
import { useUnreadStore } from '@/stores/unread';
import { storeToRefs } from 'pinia';
import { useAgendaSearch } from '@/composables/public/agenda/useAgendaSearch';

const ActualitesSegmentView = defineAsyncComponent(() => import('@/components/public/agenda/ActualitesSegmentView.vue'));
const AgendaSegmentView = defineAsyncComponent(() => import('@/components/public/agenda/AgendaSegmentView.vue'));
const TournoisSegmentView = defineAsyncComponent(() => import('@/components/public/agenda/TournoisSegmentView.vue'));
const BenevolatSegmentView = defineAsyncComponent(() => import('@/components/public/agenda/BenevolatSegmentView.vue'));

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const agendaStore = useAgendaStore();
const tournamentStore = useTournamentStore();
const benevolatStore = useBenevolatStore();
const newsStore = useNewsStore();
const unreadStore = useUnreadStore();

const { events, isLoading } = storeToRefs(agendaStore);
const { selectedSegment, searchQuery, pageTitle, searchPlaceholder, onSegmentChange } = useAgendaSearch();

const contentRef = ref();
const todayStr = agendaStore.getTodayLocal();
const tournamentError = ref<string | null>(null);
const requestedNewsId = ref<number | null>(null);
const requestedAgendaId = ref<number | null>(null);
const requestedBenevolatId = ref<number | null>(null);

const hasUnreadInCurrentSegment = computed(() => {
  if (selectedSegment.value === 'actualites') {
    return unreadStore.newsUnreadCount > 0;
  }
  if (selectedSegment.value === 'tournois') {
    return unreadStore.tournamentsUnreadCount > 0;
  }
  if (selectedSegment.value === 'benevolat') {
    return unreadStore.benevolatsUnreadCount > 0;
  }
  return false;
});

const markCurrentSegmentAsRead = () => {
  unreadStore.markAllAsSeen(selectedSegment.value);
};

// Persistance du mode de vue Agenda dans localStorage (Défaut: 'calendar')
const STORAGE_KEY = 'dame_agenda_view_mode';
const savedMode = (localStorage.getItem(STORAGE_KEY) as 'list' | 'calendar') || 'calendar';
const agendaViewMode = ref<'list' | 'calendar'>(savedMode);

const changeAgendaViewMode = (mode: 'list' | 'calendar') => {
  if (mode) {
    agendaViewMode.value = mode;
    localStorage.setItem(STORAGE_KEY, mode);
    if (mode === 'calendar') {
      searchQuery.value = '';
    } else if (mode === 'list') {
      scrollToCurrentEvent();
    }
  }
};

const goToDetail = (id: number) => {
  router.push('/agenda/' + id);
};

const goToTournamentDetail = (id: number) => {
  unreadStore.markTournamentAsSeen(id);
  router.push(`/page/${id}`);
};

const goToNewsDetail = (id: number) => {
  unreadStore.markNewsAsSeen(id);
  router.push('/news/' + id);
};

const viewBenevolat = (benevolat: Benevolat) => {
  unreadStore.markBenevolatAsSeen(benevolat.id, benevolat.modified);
  if (authStore.adminMode) {
    router.push('/admin/benevolat/' + benevolat.id);
  } else {
    if (authStore.isAuthenticated) {
      router.push('/benevolat/participation/' + benevolat.id);
    } else {
      router.push({
        path: '/login',
        query: { message: 'Identification requise pour proposer votre aide.' },
      });
    }
  }
};

const fetchNews = async () => {
  try {
    await newsStore.fetchPosts();
  } catch (err) {
    console.warn('Erreur chargement posts:', err);
  }
};

const fetchTournaments = async () => {
  tournamentError.value = null;
  try {
    await tournamentStore.fetchMenu();
  } catch {
    if (!navigator.onLine) {
      tournamentError.value = 'Vous êtes hors-ligne. Les informations sur les tournois nécessitent une connexion.';
    } else {
      tournamentError.value = 'Impossible de charger les tournois.';
    }
  }
};

const fetchBenevolats = async () => {
  try {
    await benevolatStore.fetchBenevolatsData();
  } catch (err) {
    console.error('Erreur chargement bénévolat:', err);
  }
};

const loadTabContent = () => {
  if (selectedSegment.value === 'actualites') {
    fetchNews();
  } else if (selectedSegment.value === 'agenda') {
    agendaStore.fetchAgenda();
    scrollToCurrentEvent();
  } else if (selectedSegment.value === 'tournois') {
    fetchTournaments();
  } else if (selectedSegment.value === 'benevolat') {
    fetchBenevolats();
  }
};

watch(selectedSegment, (newSeg) => {
  if (newSeg === 'agenda') {
    agendaStore.fetchAgenda();
    scrollToCurrentEvent();
  }
});

const scrollToCurrentEvent = async () => {
  await nextTick();
  const attemptScroll = (retries = 5) => {
    if (selectedSegment.value !== 'agenda' || agendaViewMode.value !== 'list') return;
    const targetEvent = events.value.find((e) => {
      const refDate = e.meta?._dame_end_date || e.meta?._dame_start_date || '';
      return refDate >= todayStr;
    });
    if (targetEvent) {
      const el = document.getElementById('event-' + targetEvent.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (retries > 0) {
        setTimeout(() => attemptScroll(retries - 1), 120);
      }
    }
  };
  setTimeout(() => attemptScroll(), 150);
};

onIonViewWillEnter(async () => {
  if (route.query.tab) {
    selectedSegment.value = route.query.tab as string;
  }

  const rawId = route.query.id;
  const parsedId = typeof rawId === 'string' ? Number(rawId) : NaN;
  const hasTargetId = !Number.isNaN(parsedId) && parsedId > 0;

  if (hasTargetId) {
    if (selectedSegment.value === 'actualites') {
      requestedNewsId.value = parsedId;
    } else if (selectedSegment.value === 'agenda') {
      requestedAgendaId.value = parsedId;
      if (agendaViewMode.value !== 'list') {
        changeAgendaViewMode('list');
      }
    } else if (selectedSegment.value === 'benevolat') {
      requestedBenevolatId.value = parsedId;
    }
  }

  if (selectedSegment.value === 'agenda') {
    if (events.value.length > 0 && !hasTargetId) {
      scrollToCurrentEvent();
    }
    try {
      await agendaStore.fetchAgenda();
    } catch (err) {
      console.error('Erreur chargement agenda:', err);
    } finally {
      if (!hasTargetId) {
        scrollToCurrentEvent();
      }
    }
  } else {
    loadTabContent();
  }
});

onIonViewDidLeave(() => {
  requestedNewsId.value = null;
  requestedAgendaId.value = null;
  requestedBenevolatId.value = null;
});
</script>
