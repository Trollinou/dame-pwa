<template>
  <div class="datatable-toolbar">
    <!-- Ligne principale : Recherche + (Sur mobile: bouton Filtres + icône Export) -->
    <div class="toolbar-primary-row">
      <div v-if="enableSearch" class="toolbar-search">
        <ion-searchbar
          :value="globalFilter"
          :placeholder="searchPlaceholder"
          animated
          class="custom-searchbar"
          @ionInput="onSearchInput"
        />
      </div>

      <!-- Boutons compacts mobile (< 768px) -->
      <div class="toolbar-mobile-controls">
        <ion-button
          v-if="filters && filters.length > 0"
          fill="outline"
          size="small"
          class="mobile-filter-trigger"
          @click="isFilterSheetOpen = true"
        >
          <ion-icon slot="start" :icon="optionsOutline" />
          <span>Filtres</span>
          <ion-badge v-if="activeChangedFilterCount > 0" color="primary" class="mobile-filter-badge">
            {{ activeChangedFilterCount }}
          </ion-badge>
        </ion-button>

        <ion-button
          v-if="exportConfig"
          fill="outline"
          size="small"
          class="mobile-export-btn"
          aria-label="Exporter CSV"
          @click="handleExport"
        >
          <ion-icon slot="icon-only" :icon="downloadOutline" />
        </ion-button>
      </div>
    </div>

    <!-- Ligne fine secondaire mobile (< 768px) : pilule rapide + puces actives -->
    <div v-if="hasSecondaryMobileBar" class="toolbar-mobile-secondary">
      <template v-for="filter in quickFilterConfigs" :key="`quick-${filter.id}`">
        <ion-chip
          v-if="filter.type === 'toggle'"
          :outline="!getToggleValue(filter.id)"
          :color="getToggleValue(filter.id) ? 'primary' : 'medium'"
          class="mobile-quick-chip"
          @click="onToggleChange(filter, !getToggleValue(filter.id))"
        >
          <ion-label>{{ filter.label }}</ion-label>
        </ion-chip>
        <ion-chip
          v-for="opt in (filter.options || [])"
          v-else
          :key="`quick-${filter.id}-${String(opt.value)}`"
          :outline="getFilterValue(filter.id) !== opt.value"
          :color="getFilterValue(filter.id) === opt.value ? 'primary' : 'medium'"
          class="mobile-quick-chip"
          @click="onFilterChange(filter, opt.value)"
        >
          <ion-label>{{ opt.label }}</ion-label>
        </ion-chip>
      </template>

      <ion-chip
        v-for="chip in activeNonQuickChips"
        :key="`chip-${chip.id}`"
        color="secondary"
        class="mobile-active-chip"
        @click="resetSingleFilter(chip.filter)"
      >
        <ion-label>{{ chip.label }}</ion-label>
        <ion-icon :icon="closeCircle" />
      </ion-chip>
    </div>

    <!-- Vue Desktop / Tablette (>= 768px) : Filtres inline & bouton CSV texte -->
    <div class="toolbar-actions toolbar-desktop-actions">
      <div v-if="filters && filters.length > 0" class="toolbar-filters">
        <ion-grid class="ion-no-padding">
          <ion-row>
            <ion-col
              v-for="filter in filters"
              :key="filter.id"
              size="12"
              size-sm="6"
              size-md="auto"
            >
              <ion-item v-if="filter.type === 'toggle'" lines="none" class="filter-item filter-item--toggle">
                <ion-toggle
                  :checked="getToggleValue(filter.id)"
                  @ionChange="(e) => onToggleChange(filter, Boolean(e.detail.checked))"
                >
                  {{ filter.label }}
                </ion-toggle>
              </ion-item>

              <ion-item v-else lines="none" class="filter-item">
                <ion-select
                  :value="getFilterValue(filter.id)"
                  interface="action-sheet"
                  :label="filter.label"
                  label-placement="stacked"
                  class="custom-select"
                  @ionChange="(e) => onFilterChange(filter, e.detail.value)"
                >
                  <ion-select-option
                    v-for="opt in (filter.options || [])"
                    :key="String(opt.value)"
                    :value="opt.value"
                  >
                    {{ opt.label }}
                  </ion-select-option>
                </ion-select>
              </ion-item>
            </ion-col>
          </ion-row>
        </ion-grid>
      </div>

      <div class="toolbar-buttons">
        <ion-button
          v-if="exportConfig"
          fill="outline"
          size="small"
          class="export-btn"
          @click="handleExport"
        >
          <ion-icon slot="start" :icon="downloadOutline" />
          Exporter CSV
        </ion-button>
      </div>
    </div>

    <!-- Bottom Sheet natif Ionic pour les filtres mobiles -->
    <ion-modal
      :is-open="isFilterSheetOpen"
      :breakpoints="[0, 0.6, 0.9]"
      :initial-breakpoint="0.6"
      class="datatable-filter-sheet"
      @didDismiss="isFilterSheetOpen = false"
    >
      <ion-header>
        <ion-toolbar>
          <ion-title>Filtres</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="isFilterSheetOpen = false">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content class="ion-padding datatable-filter-sheet__content">
        <ion-list lines="full">
          <template v-for="filter in filters" :key="`sheet-${filter.id}`">
            <ion-item v-if="filter.type === 'toggle'">
              <ion-toggle
                :checked="getToggleValue(filter.id)"
                @ionChange="(e) => onToggleChange(filter, Boolean(e.detail.checked))"
              >
                {{ filter.label }}
              </ion-toggle>
            </ion-item>

            <ion-item v-else>
              <ion-select
                :value="getFilterValue(filter.id)"
                interface="action-sheet"
                :label="filter.label"
                label-placement="stacked"
                @ionChange="(e) => onFilterChange(filter, e.detail.value)"
              >
                <ion-select-option
                  v-for="opt in (filter.options || [])"
                  :key="String(opt.value)"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </ion-select-option>
              </ion-select>
            </ion-item>
          </template>
        </ion-list>
      </ion-content>

      <ion-footer>
        <ion-toolbar class="ion-padding-horizontal">
          <div class="datatable-filter-sheet__footer">
            <ion-button fill="outline" color="medium" @click="resetAllFilters">
              Réinitialiser
            </ion-button>
            <ion-button fill="solid" color="primary" @click="isFilterSheetOpen = false">
              Appliquer
            </ion-button>
          </div>
        </ion-toolbar>
      </ion-footer>
    </ion-modal>
  </div>
</template>

<script setup lang="ts" generic="TData">
import { computed, ref } from 'vue';
import {
  IonSearchbar,
  IonGrid,
  IonRow,
  IonCol,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonToggle,
  IonButton,
  IonIcon,
  IonBadge,
  IonChip,
  IonLabel,
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonContent,
  IonList,
  IonFooter
} from '@ionic/vue';
import { downloadOutline, optionsOutline, closeCircle } from 'ionicons/icons';
import type { Table } from '@tanstack/vue-table';
import type { DataTableFilterConfig, DataTableExportConfig } from './types';
import { exportToCsv } from '../../../utils/csvExport';

const props = withDefaults(
  defineProps<{
    table: Table<TData>;
    enableSearch?: boolean;
    searchPlaceholder?: string;
    filters?: DataTableFilterConfig[];
    exportConfig?: DataTableExportConfig<TData>;
  }>(),
  {
    enableSearch: true,
    searchPlaceholder: 'Rechercher...',
    filters: () => [],
    exportConfig: undefined
  }
);

const isFilterSheetOpen = ref(false);

const globalFilter = computed(() => (props.table.getState().globalFilter as string) || '');

const onSearchInput = (e: CustomEvent) => {
  const val = e.detail.value || '';
  props.table.setGlobalFilter(val);
};

const getFilterValue = (filterId: string) => {
  const column = props.table.getColumn(filterId);
  if (!column) return 'all';
  const val = column.getFilterValue();
  return val !== undefined && val !== null ? (val as string | number) : 'all';
};

const getToggleValue = (filterId: string): boolean => {
  const column = props.table.getColumn(filterId);
  if (!column) return false;
  return column.getFilterValue() === true;
};

const onFilterChange = (filter: DataTableFilterConfig, value: unknown) => {
  const column = props.table.getColumn(filter.id);
  if (!column) return;
  if (value === 'all' || value === '' || value === null || value === undefined) {
    column.setFilterValue(undefined);
  } else {
    column.setFilterValue(value);
  }
  if (filter.onChange) {
    filter.onChange(value);
  }
};

const onToggleChange = (filter: DataTableFilterConfig, checked: boolean) => {
  const column = props.table.getColumn(filter.id);
  if (!column) return;
  column.setFilterValue(checked ? true : undefined);
  if (filter.onChange) {
    filter.onChange(checked);
  }
};

const isFilterDifferentFromDefault = (filter: DataTableFilterConfig): boolean => {
  if (filter.type === 'toggle') {
    const defaultBool = filter.defaultValue === true;
    return getToggleValue(filter.id) !== defaultBool;
  }
  const current = getFilterValue(filter.id);
  const def = filter.defaultValue !== undefined ? filter.defaultValue : 'all';
  return String(current) !== String(def);
};

const activeChangedFilterCount = computed(() => {
  return (props.filters || []).filter((f) => isFilterDifferentFromDefault(f)).length;
});

const quickFilterConfigs = computed(() =>
  (props.filters || []).filter((f) => Boolean(f.quickFilter))
);

const activeNonQuickChips = computed(() => {
  const chips: Array<{ id: string; label: string; filter: DataTableFilterConfig }> = [];
  for (const filter of props.filters || []) {
    if (filter.quickFilter) continue;

    if (filter.type === 'toggle') {
      if (getToggleValue(filter.id)) {
        chips.push({ id: filter.id, label: filter.label, filter });
      }
      continue;
    }

    const val = getFilterValue(filter.id);
    if (val !== 'all' && val !== '' && val !== undefined && val !== null) {
      const opt = (filter.options || []).find((o) => String(o.value) === String(val));
      chips.push({
        id: filter.id,
        label: opt ? opt.label : `${filter.label}: ${String(val)}`,
        filter
      });
    }
  }
  return chips;
});

const hasSecondaryMobileBar = computed(
  () => quickFilterConfigs.value.length > 0 || activeNonQuickChips.value.length > 0
);

const resetSingleFilter = (filter: DataTableFilterConfig) => {
  if (filter.type === 'toggle') {
    onToggleChange(filter, false);
    return;
  }
  onFilterChange(filter, 'all');
};

const resetAllFilters = () => {
  for (const filter of props.filters || []) {
    if (filter.type === 'toggle') {
      onToggleChange(filter, filter.defaultValue === true);
    } else {
      const def = filter.defaultValue !== undefined ? filter.defaultValue : 'all';
      onFilterChange(filter, def);
    }
  }
};

const handleExport = () => {
  if (!props.exportConfig) return;
  const filteredRows = props.table.getFilteredRowModel().rows.map((r) => r.original);
  exportToCsv(props.exportConfig.filename, props.exportConfig.columns, filteredRows);
};
</script>
