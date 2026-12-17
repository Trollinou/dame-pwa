import { defineStore } from 'pinia';
import { computed } from 'vue';
import router from '../router';
import { useAuthStore } from './auth';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { safeFetch } from '@/utils/safeFetch';
import type { EventPreparationDashboardResponse } from 'dame-types';

export interface Birthday {
	id: number;
	name: string;
	date: string;
	days_until: number;
	next_age: number;
}

export const useDashboardStore = defineStore( 'dashboard', () => {
	const authStore = useAuthStore();
	const queryClient = useQueryClient();

	const { data: rawBirthdays, isLoading } = useQuery< Birthday[] >( {
		queryKey: [ 'dashboard', 'birthdays' ],
		queryFn: async () => {
			if ( ! authStore.isAuthenticated ) {
				router.push( '/login' );
				throw new Error( 'Non authentifié' );
			}

			const response = await safeFetch(
				'/dame/v1/birthdays/upcoming?limit=5',
				{
					method: 'GET',
					headers: {
						'Content-Type': 'application/json',
					},
				}
			);

			if ( ! response.ok ) {
				throw new Error( 'Erreur serveur' );
			}

			return await response.json();
		},
		enabled: computed( () => authStore.isAuthenticated ),
	} );

	const birthdays = computed( () => rawBirthdays.value || [] );

	const { data: rawPreparation, isLoading: isPreparationLoading } =
		useQuery< EventPreparationDashboardResponse >( {
			queryKey: [ 'dashboard', 'event-preparation' ],
			queryFn: async () => {
				if ( ! authStore.isAuthenticated ) {
					throw new Error( 'Non authentifié' );
				}

				const response = await safeFetch(
					'/dame/v1/events/preparation-dashboard',
					{
						method: 'GET',
						headers: {
							'Content-Type': 'application/json',
						},
					}
				);

				if ( ! response.ok ) {
					throw new Error( 'Erreur serveur' );
				}

				return ( await response.json() ) as EventPreparationDashboardResponse;
			},
			enabled: computed(
				() => authStore.isAuthenticated && authStore.isAdmin
			),
		} );

	const preparationItems = computed(
		() => rawPreparation.value?.items || []
	);
	const totalOverdueTasks = computed(
		() => rawPreparation.value?.total_overdue_tasks || 0
	);

	/**
	 * Récupère les prochains anniversaires (Silent Refresh)
	 * @param force
	 */
	const fetchBirthdays = async ( force = false ) => {
		if ( force ) {
			await queryClient.invalidateQueries( {
				queryKey: [ 'dashboard', 'birthdays' ],
			} );
		}
	};

	/**
	 * Récupère le tableau de bord de préparation des événements
	 * @param force
	 */
	const fetchEventPreparation = async ( force = false ) => {
		if ( force ) {
			await queryClient.invalidateQueries( {
				queryKey: [ 'dashboard', 'event-preparation' ],
			} );
		}
	};

	/**
	 * Réinitialise les données du store (ex: déconnexion)
	 */
	const clearData = () => {
		// Le cache global est nettoyé par queryClient.clear() au logout
	};

	return {
		birthdays,
		isLoading,
		fetchBirthdays,
		preparationItems,
		totalOverdueTasks,
		isPreparationLoading,
		fetchEventPreparation,
		clearData,
	};
} );
