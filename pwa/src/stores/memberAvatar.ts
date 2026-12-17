import { defineStore } from 'pinia';
import { ref } from 'vue';
import { safeFetch } from '@/utils/safeFetch';
import { useAuthStore } from '@/stores/auth';
import { loadPieceSetStyle } from '@/composables/core/useChessThemeLoader';
import {
	resolveProfileAvatar,
	type MemberAvatarConfig,
} from '@/utils/eeaProfileUtils';

interface AvatarGetResponse {
	avatars?: Record< string, MemberAvatarConfig | null >;
	profiles?: Array< {
		member_id: number;
		avatar?: MemberAvatarConfig | null;
	} >;
}

interface AvatarPostResponse {
	results?: Array< {
		member_id: number;
		status: string;
	} >;
}

function resolveApiUrl(): string {
	return ( import.meta.env.VITE_API_BASE_URL || '/wp-json' ).replace(
		/\/+$/,
		''
	);
}

export const useMemberAvatarStore = defineStore( 'memberAvatar', () => {
	const authStore = useAuthStore();

	const avatarsByMemberId = ref< Record< number, MemberAvatarConfig > >( {} );
	const isLoading = ref( false );
	const isSaving = ref( false );
	const hasLoaded = ref( false );
	const isEndpointAvailable = ref( true );

	const getAvatar = (
		memberId: number | null | undefined
	): MemberAvatarConfig | null => {
		if ( ! memberId || memberId <= 0 ) {
			return null;
		}
		return avatarsByMemberId.value[ memberId ] ?? null;
	};

	const fetchAvatars = async (
		force = false
	): Promise< Record< number, MemberAvatarConfig > > => {
		if ( ! authStore.isAuthenticated || ! authStore.isRoiActive ) {
			return {};
		}
		if ( ! force && ( hasLoaded.value || ! isEndpointAvailable.value ) ) {
			return avatarsByMemberId.value;
		}
		if ( isLoading.value ) {
			return avatarsByMemberId.value;
		}

		isLoading.value = true;
		try {
			const resp = await safeFetch(
				`${ resolveApiUrl() }/roi/v1/profiles/avatar`,
				{
					method: 'GET',
					headers: {
						Authorization: `Bearer ${ authStore.token }`,
					},
				}
			);

			if (
				resp.status === 404 ||
				resp.status === 405 ||
				resp.status === 501
			) {
				isEndpointAvailable.value = false;
				hasLoaded.value = true;
				return {};
			}

			if ( ! resp.ok ) {
				console.warn(
					`[memberAvatarStore] Échec lecture avatars (${ resp.status }).`
				);
				return avatarsByMemberId.value;
			}

			const data = ( await resp
				.json()
				.catch( () => ( {} ) ) ) as AvatarGetResponse;
			const nextMap: Record< number, MemberAvatarConfig > = {};
			const pieceSets = new Set< MemberAvatarConfig[ 'piece_set' ] >();

			const applyEntry = (
				rawId: number | string,
				rawAvatar: MemberAvatarConfig | null | undefined
			) => {
				const id = Number( rawId );
				if ( ! Number.isFinite( id ) || id <= 0 || ! rawAvatar ) {
					return;
				}
				const resolved = resolveProfileAvatar( rawAvatar, id );
				nextMap[ id ] = resolved;
				pieceSets.add( resolved.piece_set );
			};

			if ( data.avatars && typeof data.avatars === 'object' ) {
				for ( const [ key, val ] of Object.entries( data.avatars ) ) {
					applyEntry( key, val );
				}
			}
			if ( Array.isArray( data.profiles ) ) {
				for ( const item of data.profiles ) {
					applyEntry( item.member_id, item.avatar );
				}
			}

			avatarsByMemberId.value = nextMap;
			hasLoaded.value = true;
			isEndpointAvailable.value = true;

			for ( const set of pieceSets ) {
				void loadPieceSetStyle( set );
			}

			return avatarsByMemberId.value;
		} catch ( error ) {
			console.warn(
				'[memberAvatarStore] Erreur lors du chargement des avatars :',
				error
			);
			return avatarsByMemberId.value;
		} finally {
			isLoading.value = false;
		}
	};

	const saveAvatar = async (
		memberId: number,
		avatar: MemberAvatarConfig
	): Promise< void > => {
		if (
			! authStore.isAuthenticated ||
			! authStore.isRoiActive ||
			memberId <= 0
		) {
			throw new Error(
				'Impossible de sauvegarder cet avatar sans profil adhérent actif.'
			);
		}

		const stamped: MemberAvatarConfig = {
			...avatar,
			updated_at: new Date().toISOString(),
		};

		isSaving.value = true;
		try {
			const resp = await safeFetch(
				`${ resolveApiUrl() }/roi/v1/profiles/avatar`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						Authorization: `Bearer ${ authStore.token }`,
					},
					body: JSON.stringify( {
						avatars: [
							{
								member_id: memberId,
								avatar: stamped,
							},
						],
					} ),
				}
			);

			if ( ! resp.ok ) {
				throw new Error(
					"Impossible d'enregistrer votre avatar pour le moment."
				);
			}

			const data = ( await resp
				.json()
				.catch( () => ( {} ) ) ) as AvatarPostResponse;
			const result = ( data.results || [] ).find(
				( r ) => Number( r.member_id ) === memberId
			);
			if ( result?.status === 'forbidden' ) {
				throw new Error(
					"Vous n'êtes pas autorisé à modifier cet avatar."
				);
			}

			avatarsByMemberId.value = {
				...avatarsByMemberId.value,
				[ memberId ]: stamped,
			};
			hasLoaded.value = true;
			isEndpointAvailable.value = true;
			void loadPieceSetStyle( stamped.piece_set );
		} finally {
			isSaving.value = false;
		}
	};

	const clearData = (): void => {
		avatarsByMemberId.value = {};
		isLoading.value = false;
		isSaving.value = false;
		hasLoaded.value = false;
		isEndpointAvailable.value = true;
	};

	return {
		avatarsByMemberId,
		isLoading,
		isSaving,
		hasLoaded,
		isEndpointAvailable,
		getAvatar,
		fetchAvatars,
		saveAvatar,
		clearData,
	};
} );
