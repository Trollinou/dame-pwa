<template>
  <ion-card class="event-prep-card ion-no-margin ion-margin-bottom">
    <ion-card-header
      :class="{ 'is-clickable': clickable }"
      @click="onHeaderClick"
    >
      <div class="event-prep-card__top">
        <ion-badge color="light" class="event-prep-card__profile">
          {{ summary.profile_label }}
        </ion-badge>
        <div class="event-prep-card__badges">
          <ion-badge :color="deltaBadgeColor" class="event-prep-card__delta">
            {{ deltaLabel }}
          </ion-badge>
          <ion-badge
            v-if="summary.overdue_count > 0"
            color="danger"
            class="event-prep-card__overdue"
          >
            ⚠ {{ summary.overdue_count }} en retard
          </ion-badge>
        </div>
      </div>

      <ion-card-title class="event-prep-card__title">
        {{ summary.title }}
      </ion-card-title>
      <ion-card-subtitle class="event-prep-card__meta">
        {{ formattedDate }} &bull;
        <strong>{{ summary.completed_count }}/{{ summary.total_applicable_count }}</strong>
        étapes
      </ion-card-subtitle>
    </ion-card-header>

    <ion-card-content class="event-prep-card__content">
      <!-- Puces synthétiques des étapes applicables + bascule dépliage -->
      <div
        class="event-prep-card__summary-row"
        role="button"
        tabindex="0"
        :aria-expanded="isExpanded"
        @click="isExpanded = !isExpanded"
        @keydown.enter.prevent="isExpanded = !isExpanded"
        @keydown.space.prevent="isExpanded = !isExpanded"
      >
        <div class="event-prep-card__dots">
          <span
            v-for="task in summary.tasks"
            :key="task.key"
            :class="['event-prep-card__dot', `is-${task.status}`]"
            :title="`${task.label} (${statusLabel(task.status)})`"
          ></span>
        </div>
        <span class="event-prep-card__toggle">
          {{ isExpanded ? 'Masquer le détail' : 'Voir les tâches' }}
          <ion-icon :icon="isExpanded ? chevronUpOutline : chevronDownOutline" />
        </span>
      </div>

      <!-- Liste complète des tâches -->
      <ion-list v-if="isExpanded" lines="inset" class="event-prep-card__tasks">
        <ion-item
          v-for="task in summary.tasks"
          :key="task.key"
          class="event-prep-card__task-item"
        >
          <span slot="start" :class="['event-prep-card__status-icon', `is-${task.status}`]">
            {{ statusIcon(task.status) }}
          </span>
          <ion-label>
            <h3 :class="{ 'is-muted': task.status === 'not_applicable' }">
              {{ task.label }}
            </h3>
            <p v-if="task.due_date && task.status !== 'not_applicable'">
              Jalon : {{ formatDateFr(task.due_date) }}
            </p>
          </ion-label>
          <ion-badge slot="end" :color="taskBadgeColor(task.status)">
            {{ statusLabel(task.status) }}
          </ion-badge>
        </ion-item>
      </ion-list>
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonBadge,
  IonList,
  IonItem,
  IonLabel,
  IonIcon
} from '@ionic/vue';
import { chevronDownOutline, chevronUpOutline } from 'ionicons/icons';
import type {
  EventChecklistStepStatus,
  EventPreparationSummary
} from 'dame-types';

const props = withDefaults(
  defineProps<{
    summary: EventPreparationSummary;
    clickable?: boolean;
    defaultExpanded?: boolean;
  }>(),
  {
    clickable: false,
    defaultExpanded: false
  }
);

const router = useRouter();
const isExpanded = ref<boolean>(props.defaultExpanded);

const formatDateFr = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const formattedDate = computed(() => {
  const start = formatDateFr(props.summary.start_date);
  if (!props.summary.end_date || props.summary.end_date === props.summary.start_date) {
    return start;
  }
  return `Du ${start} au ${formatDateFr(props.summary.end_date)}`;
});

const deltaLabel = computed(() => {
  const delta = props.summary.days_delta;
  if (delta < 0) return `J${delta}`;
  if (delta === 0) return 'J-0';
  return `J+${delta}`;
});

const deltaBadgeColor = computed(() => {
  if (props.summary.is_finished) return 'medium';
  if (props.summary.days_delta >= -7) return 'warning';
  return 'primary';
});

const statusIcon = (status: EventChecklistStepStatus): string => {
  switch (status) {
    case 'done':
      return '✓';
    case 'overdue':
      return '⚠';
    case 'upcoming':
      return '○';
    default:
      return '—';
  }
};

const statusLabel = (status: EventChecklistStepStatus): string => {
  switch (status) {
    case 'done':
      return 'Fait';
    case 'overdue':
      return 'En retard';
    case 'upcoming':
      return 'À venir';
    default:
      return 'N/A';
  }
};

const taskBadgeColor = (status: EventChecklistStepStatus): string => {
  switch (status) {
    case 'done':
      return 'success';
    case 'overdue':
      return 'danger';
    case 'upcoming':
      return 'medium';
    default:
      return 'light';
  }
};

const onHeaderClick = (): void => {
  if (props.clickable) {
    router.push(`/admin/agenda/${props.summary.id}`);
  }
};
</script>

<style scoped>
.event-prep-card {
  border-radius: 12px;
}

.event-prep-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.event-prep-card__badges {
  display: flex;
  align-items: center;
  gap: 6px;
}

.event-prep-card__profile {
  color: var(--ion-text-color, #1f2937);
}

.event-prep-card__title {
  font-size: 1rem;
  line-height: 1.3;
}

.event-prep-card__meta {
  margin-top: 4px;
  font-size: 0.85rem;
}

.is-clickable {
  cursor: pointer;
}

.event-prep-card__content {
  padding-top: 0;
}

.event-prep-card__summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 0;
  cursor: pointer;
}

.event-prep-card__dots {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.event-prep-card__dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  display: inline-block;
}

.event-prep-card__dot.is-done {
  background-color: var(--ion-color-success, #2dd36f);
}

.event-prep-card__dot.is-overdue {
  background-color: var(--ion-color-danger, #eb445a);
}

.event-prep-card__dot.is-upcoming {
  background-color: var(--ion-color-medium, #92949c);
}

.event-prep-card__dot.is-not_applicable {
  background-color: var(--ion-color-light-shade, #d7d8da);
}

.event-prep-card__toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ion-color-primary, #3880ff);
  white-space: nowrap;
}

.event-prep-card__tasks {
  margin-top: 6px;
  background: transparent;
}

.event-prep-card__task-item {
  --padding-start: 0;
  --inner-padding-end: 0;
  --min-height: 40px;
}

.event-prep-card__status-icon {
  font-weight: 700;
  width: 20px;
  text-align: center;
}

.event-prep-card__status-icon.is-done {
  color: var(--ion-color-success, #2dd36f);
}

.event-prep-card__status-icon.is-overdue {
  color: var(--ion-color-danger, #eb445a);
}

.event-prep-card__status-icon.is-upcoming {
  color: var(--ion-color-medium, #92949c);
}

.event-prep-card__status-icon.is-not_applicable {
  color: var(--ion-color-medium-tint, #a2a4ab);
}

.is-muted {
  color: var(--ion-color-medium, #92949c);
}
</style>
