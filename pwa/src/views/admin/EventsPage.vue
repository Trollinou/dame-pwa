<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Événements</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="ion-padding">
      <div class="safe-area-wrapper">
        <DataTable
          :data="adminEvents"
          :columns="columns"
          :is-loading="isAdminEventsLoading"
          search-placeholder="Rechercher un événement..."
          :filters="filterConfigs"
          :export-config="exportConfig"
          :column-visibility="{ season: false, period: false, category: false, tracked: false }"
          empty-text="Aucun événement trouvé."
          :on-row-click="goToDetail"
        >
          <!-- Slot mobile pour chaque événement -->
          <template #mobile-item="{ row }">
            <ion-label>
              <h2 v-safe-html="row.title.rendered"></h2>
              <p>
                {{ formatDateFr(row.meta?._dame_start_date) }}
                <span v-if="formatEventSchedule(row) !== '-'"> • {{ formatEventSchedule(row) }}</span>
              </p>
              <p v-if="formatEventLocation(row) !== '-'">
                {{ formatEventLocation(row) }}
              </p>
            </ion-label>
            <div slot="end" class="events-mobile-badges">
              <ion-badge
                v-if="row.preparation_summary"
                :color="row.preparation_summary.overdue_count > 0 ? 'danger' : 'success'"
                class="events-prep-badge"
              >
                {{
                  row.preparation_summary.overdue_count > 0
                    ? `⚠ ${row.preparation_summary.overdue_count}`
                    : `${row.preparation_summary.completed_count}/${row.preparation_summary.total_applicable_count}`
                }}
              </ion-badge>
              <ion-badge
                v-if="row.categories_data && row.categories_data.length > 0"
                class="admin-event-category-badge"
                :style="row.categories_data[0].color ? { '--event-cat-color': row.categories_data[0].color } : undefined"
              >
                {{ row.categories_data[0].name }}
              </ion-badge>
            </div>
          </template>
        </DataTable>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { h, ref, computed } from 'vue';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonBadge,
  IonLabel,
  IonButtons,
  IonMenuButton,
  onIonViewWillEnter
} from '@ionic/vue';
import { useRouter } from 'vue-router';
import { useAgendaStore, type AgendaEvent } from '@/stores/agenda';
import { storeToRefs } from 'pinia';
import {
  DataTable,
  type CustomColumnDef,
  type DataTableFilterConfig,
  type DataTableExportConfig
} from '@/components/shared/DataTable';
import {
  getSeasonFromDate,
  getCurrentSeason,
  formatDateFr,
  formatEventSchedule,
  formatEventLocation
} from '@/utils/seasonUtils';
import { decodeHtmlEntities } from '@/utils/stringUtils';

const router = useRouter();
const agendaStore = useAgendaStore();
const { adminEvents, availableSeasons, isAdminEventsLoading } = storeToRefs(agendaStore);

const currentSeason = getCurrentSeason();
const selectedSeason = ref<string>(currentSeason);
const todayLocal = computed(() => agendaStore.getTodayLocal());

const goToDetail = (row: AgendaEvent) => {
  router.push('/admin/agenda/' + row.id);
};

// Configuration des colonnes TanStack Table pour les Événements Admin
const columns: CustomColumnDef<AgendaEvent>[] = [
  {
    id: 'startDate',
    header: 'Date',
    accessorFn: (row) => row.meta?._dame_start_date || '',
    cell: ({ row }) => formatDateFr(row.original.meta?._dame_start_date),
    enableSorting: true,
    sortingFn: (rowA, rowB) => {
      const dateA = rowA.original.meta?._dame_start_date || '';
      const dateB = rowB.original.meta?._dame_start_date || '';
      if (dateA !== dateB) return dateA.localeCompare(dateB);
      const timeA = rowA.original.meta?._dame_start_time || '';
      const timeB = rowB.original.meta?._dame_start_time || '';
      return timeA.localeCompare(timeB);
    }
  },
  {
    id: 'schedule',
    header: 'Plage / Horaires',
    accessorFn: (row) => formatEventSchedule(row),
    cell: ({ row }) => formatEventSchedule(row.original),
    enableSorting: true
  },
  {
    id: 'title',
    header: 'Titre',
    accessorFn: (row) => decodeHtmlEntities(row.title?.raw || row.title?.rendered || ''),
    cell: ({ row }) => decodeHtmlEntities(row.original.title?.rendered || row.original.title?.raw || ''),
    enableSorting: true
  },
  {
    id: 'category',
    header: 'Catégorie',
    accessorFn: (row) => row.categories_data?.map((c) => c.name).join(', ') || '',
    cell: ({ row }) => {
      const cats = row.original.categories_data;
      if (!cats || cats.length === 0) return '-';
      return h(
        'div',
        { class: 'admin-event-categories' },
        cats.map((cat) =>
          h(
            IonBadge,
            {
              class: 'admin-event-category-badge',
              style: cat.color ? { '--event-cat-color': cat.color } : undefined
            },
            () => cat.name
          )
        )
      );
    },
    enableSorting: true
  },
  {
    id: 'location',
    header: 'Lieu',
    accessorFn: (row) => formatEventLocation(row),
    cell: ({ row }) => formatEventLocation(row.original),
    enableSorting: true
  },
  {
    id: 'preparation',
    header: 'Préparation',
    accessorFn: (row) => {
      const prep = row.preparation_summary;
      if (!prep) return '';
      return prep.overdue_count > 0
        ? `⚠ ${prep.overdue_count}`
        : `${prep.completed_count}/${prep.total_applicable_count}`;
    },
    cell: ({ row }) => {
      const prep = row.original.preparation_summary;
      if (!prep) return '—';
      return prep.overdue_count > 0
        ? `⚠ ${prep.overdue_count} (${prep.completed_count}/${prep.total_applicable_count})`
        : `✓ ${prep.completed_count}/${prep.total_applicable_count}`;
    },
    enableSorting: false
  },
  {
    id: 'season',
    header: 'Saison',
    accessorFn: (row) => getSeasonFromDate(row.meta?._dame_start_date) || '',
    filterFn: (row, columnId, filterValue) => {
      if (!filterValue || filterValue === 'all') return true;
      const rowSeason = row.getValue(columnId) as string;
      return rowSeason === String(filterValue);
    },
    enableHiding: true
  },
  {
    id: 'period',
    header: 'Période',
    accessorFn: (row) => row.meta?._dame_end_date || row.meta?._dame_start_date || '',
    filterFn: (row, columnId, filterValue) => {
      if (!filterValue || filterValue === 'all') return true;
      const refDate = (row.getValue(columnId) as string) || '';
      if (!refDate) return filterValue === 'upcoming';
      if (filterValue === 'upcoming') return refDate >= todayLocal.value;
      if (filterValue === 'past') return refDate < todayLocal.value;
      return true;
    },
    enableHiding: true
  },
  {
    id: 'category',
    header: 'Catégorie',
    accessorFn: (row) => (row.categories_data || []).map((c) => c.id),
    filterFn: (row, columnId, filterValue) => {
      if (!filterValue || filterValue === 'all') return true;
      const catIds = row.getValue(columnId) as number[];
      return Array.isArray(catIds) && catIds.includes(Number(filterValue));
    },
    enableHiding: true
  },
  {
    id: 'tracked',
    header: 'Suivis par gabarit',
    accessorFn: (row) => Boolean(row.preparation_summary),
    filterFn: (row, columnId, filterValue) => {
      if (!filterValue) return true;
      return Boolean(row.getValue(columnId));
    },
    enableHiding: true
  }
];

const availableCategories = computed(() => {
  const map = new Map<number, string>();
  for (const ev of adminEvents.value) {
    for (const cat of ev.categories_data || []) {
      if (cat.id && !map.has(cat.id)) {
        map.set(cat.id, cat.name);
      }
    }
  }
  return Array.from(map.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
});

// Configuration des filtres (Période, Saison, Catégorie, Suivis par gabarit)
const filterConfigs = computed<DataTableFilterConfig[]>(() => [
  {
    id: 'period',
    label: 'Période',
    defaultValue: 'upcoming',
    quickFilter: true,
    options: [
      { label: 'À venir', value: 'upcoming' },
      { label: 'Tous', value: 'all' },
      { label: 'Passés', value: 'past' }
    ]
  },
  {
    id: 'season',
    label: 'Saison',
    defaultValue: selectedSeason.value,
    options: [
      { label: 'Toutes les saisons', value: 'all' },
      ...availableSeasons.value.map((s) => ({ label: s, value: s }))
    ]
  },
  {
    id: 'category',
    label: 'Catégorie',
    defaultValue: 'all',
    options: [
      { label: 'Toutes les catégories', value: 'all' },
      ...availableCategories.value.map((c) => ({ label: c.name, value: c.id }))
    ]
  },
  {
    id: 'tracked',
    label: 'Suivis par gabarit',
    type: 'toggle',
    defaultValue: false
  }
]);

// Configuration de l'export Excel / CSV avec toutes les métadonnées disponibles
const exportConfig: DataTableExportConfig<AgendaEvent> = {
  filename: 'evenements',
  columns: [
    { header: 'ID', accessor: (e) => e.id },
    { header: 'Titre', accessor: (e) => e.title?.raw || e.title?.rendered || '' },
    { header: 'Date de début', accessor: (e) => formatDateFr(e.meta?._dame_start_date) },
    { header: 'Date de fin', accessor: (e) => formatDateFr(e.meta?._dame_end_date) },
    { header: 'Plage / Horaires', accessor: (e) => formatEventSchedule(e) },
    { header: 'Heure de début', accessor: (e) => e.meta?._dame_start_time || '' },
    { header: 'Heure de fin', accessor: (e) => e.meta?._dame_end_time || '' },
    {
      header: 'Journée entière',
      accessor: (e) => (e.meta?._dame_all_day === 1 || e.meta?._dame_all_day === true ? 'Oui' : 'Non')
    },
    {
      header: 'Catégorie',
      accessor: (e) => e.categories_data?.map((c) => c.name).join(', ') || ''
    },
    {
      header: 'Code couleur catégorie',
      accessor: (e) => e.categories_data?.[0]?.color || e.meta?._dame_color || ''
    },
    {
      header: 'Saison',
      accessor: (e) => getSeasonFromDate(e.meta?._dame_start_date) || ''
    },
    { header: 'Lieu', accessor: (e) => e.meta?._dame_location_name || '' },
    {
      header: 'Adresse',
      accessor: (e) => [e.meta?._dame_address, e.meta?._dame_address_1].filter(Boolean).join(' ') || ''
    },
    { header: 'Code postal', accessor: (e) => e.meta?._dame_postal_code || '' },
    { header: 'Ville', accessor: (e) => e.meta?._dame_city || '' },
    { header: 'Type de compétition', accessor: (e) => e.meta?._dame_competition_type || '' },
    {
      header: 'Niveau de compétition',
      accessor: (e) => e.meta?._dame_competition_level || e.meta?._dame_level || ''
    },
    { header: 'Description', accessor: (e) => e.meta?._dame_agenda_description || '' }
  ]
};

onIonViewWillEnter(async () => {
  await agendaStore.fetchAdminEvents();
});
</script>

<style scoped>
.events-mobile-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.events-prep-badge {
  font-size: 0.72rem;
}
</style>
