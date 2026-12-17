import { useAuthStore } from '@/stores/auth';
import { safeFetch } from '@/utils/safeFetch';
import type {
	CoursItem,
	ContenuResponse,
	SaveGameRequest,
} from '@/types/roi';
import type {
	LearningDataProvider,
	LearningProfile,
	ProgressValidationPayload,
} from './LearningDataProvider';

export class OnlineRestProvider implements LearningDataProvider {
	public readonly mode = 'online' as const;

	private getAuthHeaders(): Record< string, string > {
		const authStore = useAuthStore();
		const headers: Record< string, string > = {
			'Content-Type': 'application/json',
		};
		if ( authStore.selectedIdentity?.id ) {
			headers[ 'X-Selected-Identity' ] = authStore.selectedIdentity.id;
		}
		return headers;
	}

	public getActiveProfileId(): string | null {
		const authStore = useAuthStore();
		return authStore.selectedIdentity?.id || null;
	}

	public getActiveProfile(): LearningProfile | null {
		const authStore = useAuthStore();
		const identity = authStore.selectedIdentity;
		if ( ! identity ) {
			return null;
		}
		const memberId =
			typeof identity.member_id === 'number' ? identity.member_id : 0;
		const prenom = identity.firstname || '';
		const nom = '';
		const displayName =
			identity.name ||
			[ prenom, nom ].filter( Boolean ).join( ' ' ) ||
			'Adhérent';
		return {
			memberId,
			nom,
			prenom,
			displayName,
			groups: [],
			assignedCourseIds: [],
		};
	}

	public canAccessCours(): boolean {
		const authStore = useAuthStore();
		return Boolean(
			authStore.isAuthenticated && authStore.canAccessApprentissage
		);
	}

	public async getParcours(): Promise< CoursItem[] > {
		const apiUrl = import.meta.env.VITE_API_BASE_URL;
		const response = await safeFetch(
			`${ apiUrl }/roi/v1/parcours`,
			{
				method: 'GET',
				headers: this.getAuthHeaders(),
				cache: 'no-store',
			},
			5000
		);

		if ( ! response.ok ) {
			throw new Error( 'Impossible de charger les parcours.' );
		}
		return response.json();
	}

	public async getContenu(
		contenuId: number
	): Promise< ContenuResponse | null > {
		const apiUrl = import.meta.env.VITE_API_BASE_URL;
		const response = await safeFetch(
			`${ apiUrl }/roi/v1/contenu/${ contenuId }`,
			{
				method: 'GET',
				headers: this.getAuthHeaders(),
				cache: 'no-store',
			},
			5000
		);

		if ( ! response.ok ) {
			throw new Error(
				`Impossible de charger le contenu ${ contenuId }.`
			);
		}
		return response.json();
	}

	public async prefetchCoursContenus(): Promise< void > {
		// En mode online, le prefetch fin est géré via TanStack Query dans useApprentissageStore.
	}

	public async getProgression(): Promise< number[] > {
		const apiUrl = import.meta.env.VITE_API_BASE_URL;
		const response = await safeFetch(
			`${ apiUrl }/roi/v1/progression`,
			{
				method: 'GET',
				headers: this.getAuthHeaders(),
				cache: 'no-store',
			},
			5000
		);

		if ( ! response.ok ) {
			throw new Error( 'Impossible de charger la progression.' );
		}
		const data = await response.json();
		return Array.isArray( data ) ? data : data.elements_valides || [];
	}

	public async validerElement(
		profileId: string,
		payload: ProgressValidationPayload
	): Promise< number[] > {
		void profileId;
		const apiUrl = import.meta.env.VITE_API_BASE_URL;
		const body: {
			element_id: number;
			time_spent?: number;
			attempts?: number;
		} = {
			element_id: payload.elementId,
		};
		if (
			typeof payload.timeSpentSeconds === 'number' &&
			payload.timeSpentSeconds >= 0
		) {
			body.time_spent = Math.round( payload.timeSpentSeconds );
		}
		if (
			typeof payload.attemptsCount === 'number' &&
			payload.attemptsCount >= 1
		) {
			body.attempts = Math.round( payload.attemptsCount );
		}

		const response = await safeFetch(
			`${ apiUrl }/roi/v1/progression`,
			{
				method: 'POST',
				headers: this.getAuthHeaders(),
				body: JSON.stringify( body ),
			},
			5000
		);

		if ( ! response.ok ) {
			throw new Error(
				`Impossible de valider l'élément ${ payload.elementId }.`
			);
		}
		return this.getProgression();
	}

	public async saveGame(
		_profileId: string,
		game: SaveGameRequest & { clientUuid?: string }
	): Promise< { id: number | string; synced: boolean } > {
		const apiUrl = import.meta.env.VITE_API_BASE_URL || '';
		const endpoint = apiUrl ? `${ apiUrl }/roi/v1/games` : '/roi/v1/games';
		const response = await safeFetch( endpoint, {
			method: 'POST',
			headers: this.getAuthHeaders(),
			body: JSON.stringify( game ),
		} );

		if ( ! response.ok ) {
			throw new Error(
				`Erreur de sauvegarde serveur (${ response.status })`
			);
		}
		const data = ( await response.json().catch( () => ( {} ) ) ) as {
			id?: number;
		};
		return {
			id: data.id ?? Date.now(),
			synced: true,
		};
	}
}
