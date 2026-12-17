import { computed, type Ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { safeFetch } from '@/utils/safeFetch';
import type { Router } from 'vue-router';
import type { Identity } from './types';
import { useAgendaStore } from '../agenda';

export const useIdentitiesService = (
	token: Ref< string >,
	selectedIdentity: Ref< Identity | null >,
	router: Router,
	isAuthenticated?: Ref< boolean >
) => {
	const {
		data: queryIdentities,
		refetch: refetchIdentities,
		isLoading: isIdentitiesLoading,
	} = useQuery< Identity[] >( {
		queryKey: computed( () => [
			'identities',
			( isAuthenticated ? isAuthenticated.value : !! token.value )
				? 'authenticated'
				: 'anonymous',
		] ),
		enabled: computed( () =>
			isAuthenticated ? isAuthenticated.value : !! token.value
		),
		queryFn: async () => {
			if (
				! ( isAuthenticated ? isAuthenticated.value : !! token.value )
			) {
				return [];
			}
			const response = await safeFetch( '/dame/v1/my-identities', {
				method: 'GET',
				headers: { 'Content-Type': 'application/json' },
			} );
			if ( ! response.ok ) {
				throw new Error( 'Impossible de charger les identités.' );
			}
			const identities = ( await response.json() ) as Identity[];

			if ( selectedIdentity.value && Array.isArray( identities ) ) {
				const refreshed = identities.find(
					( item ) => item.id === selectedIdentity.value?.id
				);
				if ( refreshed ) {
					selectedIdentity.value = refreshed;
					localStorage.setItem(
						'dame_selected_identity',
						JSON.stringify( refreshed )
					);
				} else if ( identities.length > 0 ) {
					const fallbackActiveMember = identities.find(
						( item ) =>
							item.type === 'member' &&
							item.member_id > 0 &&
							( item.is_active_season ??
								item.already_registered ??
								false ) === true
					);
					const nextIdentity =
						fallbackActiveMember ?? identities[ 0 ];
					if ( nextIdentity ) {
						selectedIdentity.value = nextIdentity;
						localStorage.setItem(
							'dame_selected_identity',
							JSON.stringify( nextIdentity )
						);
						useAgendaStore().clearData();
					}
				}
			}

			return identities;
		},
	} );

	const myIdentities = computed( () => queryIdentities.value || [] );

	const selectIdentity = ( identity: Identity ) => {
		selectedIdentity.value = identity;
		localStorage.setItem(
			'dame_selected_identity',
			JSON.stringify( identity )
		);
		// Purge du cache agenda pour recharger avec les droits de la nouvelle identité
		useAgendaStore().clearData();
	};

	const fetchMyIdentities = async (): Promise< Identity[] > => {
		const res = await refetchIdentities();
		return res.data || [];
	};

	const checkIdentities = async () => {
		try {
			const identities = await fetchMyIdentities();

			if ( identities.length === 1 ) {
				selectIdentity( identities[ 0 ] );
				router.push( '/tabs/profil' );
			} else {
				router.push( '/select-person' );
			}
		} catch {
			router.push( '/select-person' );
		}
	};

	return {
		myIdentities,
		isIdentitiesLoading,
		selectIdentity,
		fetchMyIdentities,
		checkIdentities,
	};
};
