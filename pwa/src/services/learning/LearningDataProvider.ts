import type { InjectionKey } from 'vue';
import type {
	CoursItem,
	ContenuResponse,
	SavedGame,
	SaveGameRequest,
} from '@/types/roi';

export interface LearningProfile {
	memberId: number;
	nom: string;
	prenom: string;
	displayName: string;
	groups: Array< { id: number; name: string; slug: string } >;
	assignedCourseIds: number[];
}

export interface ProgressValidationPayload {
	elementId: number;
	timeSpentSeconds?: number;
	attemptsCount?: number;
}

export interface LearningDataProvider {
	readonly mode: 'online' | 'offline';
	readonly deviceMode?: 'club' | 'individual';

	// Profil actif & accès
	getActiveProfileId: () => string | null;
	getActiveProfile: () => LearningProfile | null;
	clearActiveProfile?: () => void;
	canAccessCours: () => boolean;

	// Parcours & Contenus
	getParcours: ( _profileId: string ) => Promise< CoursItem[] >;
	getContenu: ( _contenuId: number ) => Promise< ContenuResponse | null >;
	prefetchCoursContenus: (
		_coursId: number,
		_profileId: string
	) => Promise< void >;

	// Progression
	getProgression: ( _profileId: string ) => Promise< number[] >;
	validerElement: (
		_profileId: string,
		_payload: ProgressValidationPayload
	) => Promise< number[] >;

	// Contournement local des vidéos hors-ligne (non validé côté serveur)
	skipVideoLocally?: (
		_profileId: string,
		_elementId: number
	) => Promise< void >;
	isElementLocallySkipped?: (
		_profileId: string,
		_elementId: number
	) => boolean;

	// Parties (PlayPage / AnalysisPage)
	saveGame: (
		_profileId: string,
		_game: SaveGameRequest & { clientUuid?: string }
	) => Promise< { id: number | string; synced: boolean } >;
	getLocalGames?: ( _profileId: string ) => Promise< SavedGame[] >;

	// Résolution média hors-ligne (images de leçons)
	resolveMediaUrl?: ( _originalUrl: string ) => Promise< string >;
}

export const LEARNING_DATA_PROVIDER: InjectionKey< LearningDataProvider > =
	Symbol( 'LEARNING_DATA_PROVIDER' );

let activeProvider: LearningDataProvider | null = null;

export function setActiveLearningDataProvider(
	provider: LearningDataProvider
): void {
	activeProvider = provider;
}

export function getActiveLearningDataProvider(): LearningDataProvider | null {
	return activeProvider;
}
