import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import { useAuthStore } from './auth';
import { safeFetch } from '@/utils/safeFetch';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import {
	getActiveLearningDataProvider,
	type LearningDataProvider,
	type LearningProfile,
} from '@/services/learning/LearningDataProvider';
import { OnlineRestProvider } from '@/services/learning/OnlineRestProvider';
import type {
	ContenuResponse,
	ExerciceData,
	LeconData,
	VideoData,
	CoursItem,
	PlaylistItem,
	ExerciseConfig,
} from '@/types/roi';

export type {
	ContenuResponse,
	ExerciceData,
	LeconData,
	VideoData,
	CoursItem,
	PlaylistItem,
	ExerciseConfig,
};

export const useApprentissageStore = defineStore( 'apprentissage', () => {
	const provider: LearningDataProvider =
		getActiveLearningDataProvider() ?? new OnlineRestProvider();
	const isOfflineMode = computed( () => provider.mode === 'offline' );

	const authStore = useAuthStore();
	const queryClient = useQueryClient();

	const contenuActuelId = ref< number | null >( null );
	const isCustomLoading = ref( false );

	// État réactif dédié au mode hors-ligne (alimenté par OfflineIndexedDbProvider)
	const offlineParcours = ref< CoursItem[] >( [] );
	const offlineProgression = ref< number[] >( [] );
	const offlineContenu = ref< ContenuResponse | null >( null );
	const offlineContenuLoading = ref( false );
	const offlineParcoursLoading = ref( false );
	const offlineSkipVersion = ref( 0 );

	const isFreeAccessMode = computed(
		() => ! isOfflineMode.value && authStore.isFreeAccessAdmin
	);
	const localFreeAccessValidated = ref< number[] >( [] );

	const activeProfile = computed< LearningProfile | null >( () =>
		provider.getActiveProfile()
	);
	const deviceMode = computed< 'club' | 'individual' | undefined >(
		() => provider.deviceMode
	);
	const canAccessCours = computed< boolean >( () =>
		provider.canAccessCours()
	);
	const clearActiveProfile = (): void => {
		provider.clearActiveProfile?.();
		clearData();
	};

	// Headers de sécurité (Authorization injecté nativement par safeFetch / sdk.fetchWithAuth)
	const getAuthHeaders = (): Record< string, string > => {
		const headers: Record< string, string > = {
			'Content-Type': 'application/json',
		};
		if ( authStore.selectedIdentity?.id ) {
			headers[ 'X-Selected-Identity' ] = authStore.selectedIdentity.id;
		}
		return headers;
	};

	// 1. Query des Parcours (Online uniquement)
	const {
		data: queryParcours,
		isLoading: isParcoursLoading,
		refetch: refetchParcours,
	} = useQuery< CoursItem[] >( {
		queryKey: computed( () => [
			'parcours',
			authStore.selectedIdentity?.id || 'default',
		] ),
		enabled: computed(
			() =>
				! isOfflineMode.value &&
				authStore.canAccessApprentissageExercises
		),
		queryFn: async () => {
			const apiUrl = import.meta.env.VITE_API_BASE_URL;
			const response = await safeFetch(
				`${ apiUrl }/roi/v1/parcours`,
				{
					method: 'GET',
					headers: getAuthHeaders(),
					cache: 'no-store',
				},
				5000
			);

			if ( ! response.ok ) {
				throw new Error( 'Impossible de charger les parcours.' );
			}
			return response.json();
		},
	} );

	// 2. Query de Progression
	const { data: queryProgression, refetch: refetchProgression } = useQuery<
		number[]
	>( {
		queryKey: computed( () => [
			'progression',
			authStore.selectedIdentity?.id || 'default',
		] ),
		enabled: computed(
			() =>
				! isOfflineMode.value &&
				authStore.canAccessApprentissageExercises &&
				! authStore.isFreeAccessAdmin
		),
		queryFn: async () => {
			const apiUrl = import.meta.env.VITE_API_BASE_URL;
			const response = await safeFetch(
				`${ apiUrl }/roi/v1/progression`,
				{
					method: 'GET',
					headers: getAuthHeaders(),
					cache: 'no-store',
				},
				5000
			);

			if ( ! response.ok ) {
				throw new Error( 'Impossible de charger la progression.' );
			}
			const data = await response.json();
			return Array.isArray( data ) ? data : data.elements_valides || [];
		},
	} );

	// 3. Query du Contenu Actuel
	const { data: queryContenu, isLoading: isContenuLoading } =
		useQuery< ContenuResponse | null >( {
			queryKey: computed( () => [
				'contenu',
				contenuActuelId.value,
				authStore.selectedIdentity?.id || 'default',
			] ),
			enabled: computed(
				() => ! isOfflineMode.value && contenuActuelId.value !== null
			),
			queryFn: async () => {
				if ( ! contenuActuelId.value ) {
					return null;
				}
				const apiUrl = import.meta.env.VITE_API_BASE_URL;
				const response = await safeFetch(
					`${ apiUrl }/roi/v1/contenu/${ contenuActuelId.value }`,
					{
						method: 'GET',
						headers: getAuthHeaders(),
						cache: 'no-store',
					},
					5000
				);

				if ( ! response.ok ) {
					throw new Error(
						`Impossible de charger le contenu ${ contenuActuelId.value }.`
					);
				}
				return response.json();
			},
		} );

	// Computed properties
	const parcours = computed( () =>
		isOfflineMode.value
			? offlineParcours.value
			: queryParcours.value || []
	);
	const elementsValides = computed( () => {
		if ( isOfflineMode.value ) {
			return offlineProgression.value;
		}
		if ( isFreeAccessMode.value ) {
			return localFreeAccessValidated.value;
		}
		return queryProgression.value || [];
	} );
	const contenuActuel = computed( () =>
		isOfflineMode.value
			? offlineContenu.value
			: queryContenu.value || null
	);
	const isLoading = computed( () =>
		isOfflineMode.value
			? offlineParcoursLoading.value || isCustomLoading.value
			: isParcoursLoading.value || isCustomLoading.value
	);
	const isContenuEffectiveLoading = computed( () =>
		isOfflineMode.value
			? offlineContenuLoading.value
			: isContenuLoading.value
	);

	// Getters
	const isCoursUnlocked = computed( () => {
		return ( coursIndex: number ): boolean => {
			if ( isFreeAccessMode.value ) {
				return true;
			}
			const cours = parcours.value[ coursIndex ];
			if ( ! cours ) {
				return false;
			}
			// Les cours assignés par les entraîneurs sont immédiatement déverrouillés
			if ( cours.unlocked_by_assignment || cours.is_assigned ) {
				return true;
			}
			if ( coursIndex <= 0 ) {
				return true;
			}
			// Trouver le cours précédent faisant partie du tronc commun
			let previousTroncIndex = coursIndex - 1;
			while (
				previousTroncIndex >= 0 &&
				( parcours.value[ previousTroncIndex ]?.is_assigned ||
					parcours.value[ previousTroncIndex ]
						?.unlocked_by_assignment )
			) {
				previousTroncIndex--;
			}
			if ( previousTroncIndex < 0 ) {
				return true;
			}
			const coursPrecedent = parcours.value[ previousTroncIndex ];
			if ( ! coursPrecedent ) {
				return true;
			}
			return coursPrecedent.playlist.every( ( item ) =>
				elementsValides.value.includes( item.id )
			);
		};
	} );

	const coursAssignes = computed( () =>
		parcours.value.filter(
			( c ) => c.is_assigned || c.unlocked_by_assignment
		)
	);

	const coursTroncCommun = computed( () =>
		parcours.value.filter(
			( c ) => ! c.is_assigned && ! c.unlocked_by_assignment
		)
	);

	const niveauxDisponibles = computed< number[] >( () => {
		const levels = new Set< number >();
		for ( const cours of coursTroncCommun.value ) {
			if ( typeof cours.niveau === 'number' ) {
				levels.add( cours.niveau );
			}
		}
		return Array.from( levels ).sort( ( a, b ) => a - b );
	} );

	const prochainContenuAReprendre = computed< {
		cours: CoursItem;
		item: PlaylistItem;
		playlistIndex: number;
	} | null >( () => {
		for ( const cours of coursTroncCommun.value ) {
			const parcoursIdx = parcours.value.findIndex(
				( c ) => c.id === cours.id
			);
			if ( parcoursIdx < 0 || ! isCoursUnlocked.value( parcoursIdx ) ) {
				continue;
			}
			const playlist = cours.playlist || [];
			const nextIdx = playlist.findIndex(
				( item ) => ! elementsValides.value.includes( item.id )
			);
			if ( nextIdx !== -1 && playlist[ nextIdx ] ) {
				return {
					cours,
					item: playlist[ nextIdx ],
					playlistIndex: nextIdx,
				};
			}
		}
		return null;
	} );

	const getProchainCours = ( coursId: number ): CoursItem | null => {
		const idx = coursTroncCommun.value.findIndex(
			( c ) => c.id === coursId
		);
		if ( idx === -1 || idx >= coursTroncCommun.value.length - 1 ) {
			return null;
		}
		return coursTroncCommun.value[ idx + 1 ] ?? null;
	};

	const isElementUnlocked = computed( () => {
		return ( coursIndex: number, playlistIndex: number ): boolean => {
			if ( isFreeAccessMode.value ) {
				return true;
			}
			if ( ! isCoursUnlocked.value( coursIndex ) ) {
				return false;
			}
			if ( playlistIndex <= 0 ) {
				return true;
			}
			const cours = parcours.value[ coursIndex ];
			if ( ! cours ) {
				return false;
			}
			const elementPrecedent = cours.playlist[ playlistIndex - 1 ];
			if ( ! elementPrecedent ) {
				return false;
			}
			// Déclenche la réactivité lors d'un contournement local de vidéo hors-ligne
			void offlineSkipVersion.value;
			if ( elementsValides.value.includes( elementPrecedent.id ) ) {
				return true;
			}
			if ( isOfflineMode.value ) {
				const profileId = provider.getActiveProfileId();
				if (
					profileId &&
					provider.isElementLocallySkipped?.(
						profileId,
						elementPrecedent.id
					)
				) {
					return true;
				}
			}
			return false;
		};
	} );

	/**
	 * Synchronisation sélective et fine du cache des contenus :
	 * Compare les dates 'modified' des éléments de la playlist avec le cache local TanStack Query.
	 * Invalide uniquement les éléments modifiés côté serveur pour éviter les requêtes inutiles.
	 * @param coursList
	 */
	const syncContenuCache = ( coursList: CoursItem[] ): void => {
		if ( ! Array.isArray( coursList ) ) {
			return;
		}
		const identityId = authStore.selectedIdentity?.id || 'default';
		for ( const cours of coursList ) {
			if ( ! Array.isArray( cours.playlist ) ) {
				continue;
			}
			for ( const item of cours.playlist ) {
				if ( ! item.id || ! item.modified ) {
					continue;
				}
				const cached = queryClient.getQueryData< ContenuResponse >( [
					'contenu',
					item.id,
					identityId,
				] );
				// Si le contenu est déjà en cache et que sa date modified ne correspond plus à celle du serveur
				if (
					cached &&
					cached.modified &&
					cached.modified !== item.modified
				) {
					queryClient.invalidateQueries( {
						queryKey: [ 'contenu', item.id, identityId ],
					} );
				}
			}
		}
	};

	// Surveille les mises à jour des parcours pour invalider automatiquement les exercices modifiés
	watch(
		queryParcours,
		( newParcours ) => {
			if ( newParcours ) {
				syncContenuCache( newParcours );
			}
		},
		{ immediate: true }
	);

	// Actions
	const fetchParcours = async ( force = false ): Promise< void > => {
		if ( isOfflineMode.value ) {
			const profileId = provider.getActiveProfileId();
			if ( ! profileId ) {
				offlineParcours.value = [];
				return;
			}
			offlineParcoursLoading.value = true;
			try {
				offlineParcours.value = await provider.getParcours( profileId );
			} finally {
				offlineParcoursLoading.value = false;
			}
			return;
		}
		if ( ! authStore.canAccessApprentissageExercises ) {
			return;
		}
		if ( force ) {
			await queryClient.invalidateQueries( {
				queryKey: [ 'parcours' ],
			} );
		} else {
			await refetchParcours();
		}
	};

	const fetchProgression = async ( force = false ): Promise< void > => {
		if ( isOfflineMode.value ) {
			const profileId = provider.getActiveProfileId();
			if ( ! profileId ) {
				offlineProgression.value = [];
				return;
			}
			offlineProgression.value =
				await provider.getProgression( profileId );
			return;
		}
		if (
			! authStore.canAccessApprentissageExercises ||
			authStore.isFreeAccessAdmin
		) {
			return;
		}
		if ( force ) {
			await queryClient.invalidateQueries( {
				queryKey: [ 'progression' ],
			} );
		} else {
			await refetchProgression();
		}
	};

	const fetchContenu = async (
		id: number
	): Promise< ContenuResponse | null > => {
		contenuActuelId.value = id;

		if ( isOfflineMode.value ) {
			offlineContenuLoading.value = true;
			try {
				const data = await provider.getContenu( id );
				offlineContenu.value = data;
				return data;
			} finally {
				offlineContenuLoading.value = false;
			}
		}
		const identityId = authStore.selectedIdentity?.id || 'default';

		// Recherche du 'modified' attendu selon le listing des parcours
		let expectedModified: string | undefined;
		for ( const cours of parcours.value ) {
			const found = cours.playlist?.find( ( p ) => p.id === id );
			if ( found?.modified ) {
				expectedModified = found.modified;
				break;
			}
		}

		const cached = queryClient.getQueryData< ContenuResponse >( [
			'contenu',
			id,
			identityId,
		] );

		// Si les données en cache sont obsolètes par rapport au parcours, invalider pour forcer la mise à jour
		if (
			cached &&
			expectedModified &&
			cached.modified &&
			cached.modified !== expectedModified
		) {
			await queryClient.invalidateQueries( {
				queryKey: [ 'contenu', id, identityId ],
			} );
		}

		return await queryClient.ensureQueryData< ContenuResponse | null >( {
			queryKey: [ 'contenu', id, identityId ],
			queryFn: async () => {
				const apiUrl = import.meta.env.VITE_API_BASE_URL;
				const response = await safeFetch(
					`${ apiUrl }/roi/v1/contenu/${ id }`,
					{
						method: 'GET',
						headers: getAuthHeaders(),
						cache: 'no-store',
					},
					5000
				);

				if ( ! response.ok ) {
					throw new Error(
						`Impossible de charger le contenu ${ id }.`
					);
				}
				return response.json();
			},
		} );
	};

	const validerElement = async (
		id: number,
		timeSpentSeconds?: number,
		attemptsCount?: number
	): Promise< void > => {
		if ( isOfflineMode.value ) {
			const profileId = provider.getActiveProfileId();
			if ( ! profileId ) {
				return;
			}
			if ( ! offlineProgression.value.includes( id ) ) {
				offlineProgression.value = [ ...offlineProgression.value, id ];
			}
			offlineProgression.value = await provider.validerElement(
				profileId,
				{
					elementId: id,
					timeSpentSeconds,
					attemptsCount,
				}
			);
			return;
		}
		if ( isFreeAccessMode.value ) {
			if ( ! localFreeAccessValidated.value.includes( id ) ) {
				localFreeAccessValidated.value = [
					...localFreeAccessValidated.value,
					id,
				];
			}
			return;
		}
		if ( ! authStore.canAccessApprentissageExercises ) {
			return;
		}
		const identityId = authStore.selectedIdentity?.id || 'default';
		const progressionKey = [ 'progression', identityId ];

		// 1. Mise à jour optimiste immédiate dans le cache TanStack Query
		const currentProgress =
			queryClient.getQueryData< number[] >( progressionKey ) || [];
		if ( ! currentProgress.includes( id ) ) {
			queryClient.setQueryData< number[] >( progressionKey, [
				...currentProgress,
				id,
			] );
		}

		try {
			const apiUrl = import.meta.env.VITE_API_BASE_URL;
			const body: {
				element_id: number;
				time_spent?: number;
				attempts?: number;
			} = {
				element_id: id,
			};
			if (
				typeof timeSpentSeconds === 'number' &&
				timeSpentSeconds >= 0
			) {
				body.time_spent = Math.round( timeSpentSeconds );
			}
			if ( typeof attemptsCount === 'number' && attemptsCount >= 1 ) {
				body.attempts = Math.round( attemptsCount );
			}

			const response = await safeFetch(
				`${ apiUrl }/roi/v1/progression`,
				{
					method: 'POST',
					headers: getAuthHeaders(),
					body: JSON.stringify( body ),
				},
				5000
			);

			if ( ! response.ok ) {
				throw new Error( `Impossible de valider l'élément ${ id }.` );
			}

			// Invalidation du cache de progression pour forcer la synchronisation avec le serveur
			await queryClient.invalidateQueries( {
				queryKey: [ 'progression' ],
			} );
		} catch ( error ) {
			console.error(
				"Erreur lors de la validation de l'élément :",
				error
			);
		}
	};

	const skipVideoLocally = async ( elementId: number ): Promise< void > => {
		if ( ! isOfflineMode.value ) {
			return;
		}
		const profileId = provider.getActiveProfileId();
		if ( ! profileId || ! provider.skipVideoLocally ) {
			return;
		}
		await provider.skipVideoLocally( profileId, elementId );
		offlineSkipVersion.value++;
	};

	const prefetchCoursContenus = ( coursId: number ): void => {
		if ( isOfflineMode.value ) {
			return;
		}
		const coursTarget = parcours.value.find( ( c ) => c.id === coursId );
		if ( ! coursTarget || ! coursTarget.playlist ) {
			return;
		}

		const identityId = authStore.selectedIdentity?.id || 'default';
		const apiUrl = import.meta.env.VITE_API_BASE_URL;

		coursTarget.playlist.forEach( ( item ) => {
			const cached = queryClient.getQueryData< ContenuResponse >( [
				'contenu',
				item.id,
				identityId,
			] );

			// Économie réseau mobile : si l'élément est déjà en cache avec la même date modified, aucune requête n'est émise
			if (
				cached &&
				item.modified &&
				cached.modified &&
				cached.modified === item.modified
			) {
				return;
			}

			queryClient.prefetchQuery( {
				queryKey: [ 'contenu', item.id, identityId ],
				queryFn: async () => {
					const response = await safeFetch(
						`${ apiUrl }/roi/v1/contenu/${ item.id }`,
						{
							method: 'GET',
							headers: getAuthHeaders(),
							cache: 'no-store',
						},
						5000
					);
					if ( ! response.ok ) {
						return null;
					}
					return response.json();
				},
				staleTime: 1000 * 60 * 60,
			} );
		} );
	};

	const clearData = () => {
		contenuActuelId.value = null;
		offlineParcours.value = [];
		offlineProgression.value = [];
		offlineContenu.value = null;
		localFreeAccessValidated.value = [];
		queryClient.removeQueries( { queryKey: [ 'parcours' ] } );
		queryClient.removeQueries( { queryKey: [ 'progression' ] } );
		queryClient.removeQueries( { queryKey: [ 'contenu' ] } );
	};

	return {
		isOfflineMode,
		isFreeAccessMode,
		deviceMode,
		activeProfile,
		canAccessCours,
		clearActiveProfile,
		parcours,
		coursAssignes,
		coursTroncCommun,
		niveauxDisponibles,
		prochainContenuAReprendre,
		getProchainCours,
		contenuActuel,
		elementsValides,
		isLoading,
		isContenuLoading: isContenuEffectiveLoading,
		isCoursUnlocked,
		isElementUnlocked,
		fetchParcours,
		fetchProgression,
		fetchContenu,
		prefetchCoursContenus,
		validerElement,
		skipVideoLocally,
		clearData,
	};
} );
