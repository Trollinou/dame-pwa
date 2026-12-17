import type {
	CoursItem,
	ContenuResponse,
	SavedGame,
	SaveGameRequest,
} from '@/types/roi';
import {
	offlineDb,
	type RoiLearningOfflineDb,
	type OfflineProfileRecord,
} from '@/services/offline/db';
import { useEeaSessionStore } from '@/stores/eeaSession';
import type {
	LearningDataProvider,
	LearningProfile,
	ProgressValidationPayload,
} from './LearningDataProvider';

const CHAPTER_ORDER_MAP: Record< string, number > = {
	Matérialité: 1,
	'Activité des Pièces': 2,
	'Sécurité du Roi': 3,
	'Structure de Pions': 4,
	Combination: 5,
};

function getChapterOrder( chapterName: string ): number {
	return CHAPTER_ORDER_MAP[ chapterName ] ?? 99;
}

function generateUuidV4(): string {
	if (
		typeof crypto !== 'undefined' &&
		typeof crypto.randomUUID === 'function'
	) {
		return crypto.randomUUID();
	}
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace( /[xy]/g, ( c ) => {
		const r = Math.floor( Math.random() * 16 );
		const v = c === 'x' ? r : ( r % 4 ) + 8;
		return v.toString( 16 );
	} );
}

export interface OfflineProviderDeps {
	db?: RoiLearningOfflineDb;
	getSessionProfile?: () => OfflineProfileRecord | null;
	onMutation?: () => void | Promise< void >;
}

export class OfflineIndexedDbProvider implements LearningDataProvider {
	public readonly mode = 'offline' as const;
	private readonly db: RoiLearningOfflineDb;
	private readonly getSessionProfileOverride?: () => OfflineProfileRecord | null;
	private readonly onMutation?: () => void | Promise< void >;
	private skippedVideosCache = new Map< string, Set< number > >();

	public constructor( deps: OfflineProviderDeps = {} ) {
		this.db = deps.db ?? offlineDb;
		this.getSessionProfileOverride = deps.getSessionProfile;
		this.onMutation = deps.onMutation;
	}

	private getCurrentProfileRecord(): OfflineProfileRecord | null {
		if ( this.getSessionProfileOverride ) {
			return this.getSessionProfileOverride();
		}
		try {
			return useEeaSessionStore().activeProfile;
		} catch {
			return null;
		}
	}

	public get deviceMode(): 'club' | 'individual' | undefined {
		try {
			return useEeaSessionStore().mode ?? undefined;
		} catch {
			return undefined;
		}
	}

	public clearActiveProfile(): void {
		try {
			useEeaSessionStore().clearActiveProfile();
		} catch {
			// Hors contexte Pinia
		}
	}

	public getActiveProfileId(): string | null {
		const profile = this.getCurrentProfileRecord();
		return profile ? String( profile.memberId ) : null;
	}

	public getActiveProfile(): LearningProfile | null {
		const profile = this.getCurrentProfileRecord();
		if ( ! profile ) {
			return null;
		}
		return {
			memberId: profile.memberId,
			nom: profile.nom,
			prenom: profile.prenom,
			displayName: profile.displayName,
			groups: profile.groups,
			assignedCourseIds: profile.assignedCourseIds,
		};
	}

	public canAccessCours(): boolean {
		return this.getCurrentProfileRecord() !== null;
	}

	public async getParcours( profileId: string ): Promise< CoursItem[] > {
		const memberId = parseInt( profileId, 10 );
		const profile = ! isNaN( memberId )
			? await this.db.profiles.get( memberId )
			: null;
		const assignedSet = new Set< number >(
			profile?.assignedCourseIds ?? []
		);
		const profileGroupIds = new Set< number >(
			( profile?.groups ?? [] ).map( ( g ) => g.id )
		);

		const courses = await this.db.courses.toArray();
		const hasCompleteSortIndex = courses.every(
			( c ) => typeof c.sortIndex === 'number'
		);
		courses.sort( ( a, b ) => {
			if ( hasCompleteSortIndex ) {
				return ( a.sortIndex as number ) - ( b.sortIndex as number );
			}
			if ( a.niveau !== b.niveau ) {
				return a.niveau - b.niveau;
			}
			const chapA = getChapterOrder( a.chapitre_nom );
			const chapB = getChapterOrder( b.chapitre_nom );
			if ( chapA !== chapB ) {
				return chapA - chapB;
			}
			if ( a.ordre !== b.ordre ) {
				return a.ordre - b.ordre;
			}
			return a.id - b.id;
		} );

		const result: CoursItem[] = [];
		for ( const c of courses ) {
			const isRestricted = c.audience_type === 'restricted';
			const isAssignedForGroup = Boolean(
				c.target_groups?.some( ( gid ) =>
					profileGroupIds.has( Number( gid ) )
				)
			);
			const isAssignedForMember =
				assignedSet.has( c.id ) ||
				Boolean(
					c.target_members?.some(
						( mid ) => Number( mid ) === memberId
					)
				) ||
				isAssignedForGroup;

			// En mode Club, masquer les cours restreints qui ne ciblent pas l'élève actif.
			if ( isRestricted && ! isAssignedForMember ) {
				continue;
			}

			const isAssigned = isRestricted
				? isAssignedForMember
				: Boolean(
						assignedSet.has( c.id ) ||
							( ! c.audience_type && c.is_assigned_global )
				  );

			result.push( {
				id: Number( c.id ),
				titre: c.titre,
				niveau: Number( c.niveau ),
				ordre: Number( c.ordre ),
				chapitre_nom: c.chapitre_nom,
				chapitre_couleur: c.chapitre_couleur || 'primary',
				audience_type: c.audience_type ?? 'all',
				target_groups: ( c.target_groups ?? [] ).map( Number ),
				target_members: ( c.target_members ?? [] ).map( Number ),
				is_assigned: isAssigned,
				unlocked_by_assignment: isAssigned,
				playlist: ( c.playlist ?? [] ).map( ( item ) => ( {
					...item,
					id: Number( item.id ),
				} ) ),
			} );
		}

		return result;
	}

	public async getContenu(
		contenuId: number
	): Promise< ContenuResponse | null > {
		const record = await this.db.contents.get( contenuId );
		return record ? record.payload : null;
	}

	public async prefetchCoursContenus(): Promise< void > {
		// Tous les contenus sont déjà stockés localement dans IndexedDB.
	}

	public async getProgression( profileId: string ): Promise< number[] > {
		const memberId = parseInt( profileId, 10 );
		if ( isNaN( memberId ) ) {
			return [];
		}
		const profile = await this.db.profiles.get( memberId );
		if ( ! profile ) {
			return [];
		}
		this.skippedVideosCache.set(
			profileId,
			new Set( profile.localOverrideSkippedVideos ?? [] )
		);
		return ( profile.elementsValides ?? [] ).map( Number );
	}

	public async validerElement(
		profileId: string,
		payload: ProgressValidationPayload
	): Promise< number[] > {
		const memberId = parseInt( profileId, 10 );
		if ( isNaN( memberId ) ) {
			return [];
		}

		const nowIso = new Date().toISOString();
		const clientEventUuid = generateUuidV4();

		const updatedElements = await this.db.transaction(
			'rw',
			[ this.db.profiles, this.db.sync_outbox_progress ],
			async () => {
				const profile = await this.db.profiles.get( memberId );
				if ( ! profile ) {
					return [];
				}
				const currentSet = new Set< number >(
					profile.elementsValides ?? []
				);
				currentSet.add( payload.elementId );
				const nextElements = Array.from( currentSet );

				const nextMeta = { ...( profile.progressionMeta ?? {} ) };
				if ( ! nextMeta[ payload.elementId ] ) {
					nextMeta[ payload.elementId ] = { validatedAt: nowIso };
				}

				await this.db.profiles.update( memberId, {
					elementsValides: nextElements,
					progressionMeta: nextMeta,
				} );

				await this.db.sync_outbox_progress.add( {
					clientEventUuid,
					memberId,
					elementId: payload.elementId,
					timeSpentSeconds: payload.timeSpentSeconds,
					attemptsCount: payload.attemptsCount,
					validatedAtClient: nowIso,
					status: 'pending',
				} );

				return nextElements;
			}
		);

		await this.notifyMutation();
		return updatedElements;
	}

	public async skipVideoLocally(
		profileId: string,
		elementId: number
	): Promise< void > {
		const memberId = parseInt( profileId, 10 );
		if ( isNaN( memberId ) ) {
			return;
		}
		const profile = await this.db.profiles.get( memberId );
		if ( ! profile ) {
			return;
		}
		const skipped = new Set< number >(
			profile.localOverrideSkippedVideos ?? []
		);
		skipped.add( elementId );
		await this.db.profiles.update( memberId, {
			localOverrideSkippedVideos: Array.from( skipped ),
		} );
		this.skippedVideosCache.set( profileId, skipped );
	}

	public isElementLocallySkipped(
		profileId: string,
		elementId: number
	): boolean {
		const cached = this.skippedVideosCache.get( profileId );
		if ( cached ) {
			return cached.has( elementId );
		}
		const current = this.getCurrentProfileRecord();
		if ( current && String( current.memberId ) === profileId ) {
			return Boolean(
				current.localOverrideSkippedVideos?.includes( elementId )
			);
		}
		return false;
	}

	public async saveGame(
		profileId: string,
		game: SaveGameRequest & { clientUuid?: string }
	): Promise< { id: number | string; synced: boolean } > {
		const memberId = parseInt( profileId, 10 ) || game.member_id || 0;
		const clientUuid = game.clientUuid || generateUuidV4();
		const nowIso = game.game_date || new Date().toISOString();

		await this.db.local_games.put( {
			clientUuid,
			memberId,
			difficultyLevel: game.difficulty_level ?? 0,
			hintsCount: game.hints_count ?? 0,
			takebacksCount: game.takebacks_count ?? 0,
			durationSeconds: game.duration ?? 0,
			pgn: game.pgn,
			playedAtClient: nowIso,
			syncStatus: 'pending',
			createdAt: nowIso,
		} );

		await this.notifyMutation();
		return {
			id: clientUuid,
			synced: false,
		};
	}

	public async getLocalGames( profileId: string ): Promise< SavedGame[] > {
		const memberId = parseInt( profileId, 10 );
		if ( isNaN( memberId ) ) {
			return [];
		}
		const rows = await this.db.local_games
			.where( 'memberId' )
			.equals( memberId )
			.reverse()
			.sortBy( 'createdAt' );

		return rows.map( ( row, index ) => ( {
			id: index + 1,
			title: `Partie (Elo ${ row.difficultyLevel })`,
			date: row.playedAtClient,
			member_id: row.memberId,
			difficulty_level: row.difficultyLevel,
			hints_count: row.hintsCount,
			takebacks_count: row.takebacksCount,
			duration: row.durationSeconds,
			pgn: row.pgn,
			game_date: row.playedAtClient,
		} ) );
	}

	private async notifyMutation(): Promise< void > {
		if ( this.onMutation ) {
			await this.onMutation();
			return;
		}
		try {
			const session = useEeaSessionStore();
			await session.refreshCounts();
			await session.loadFromDb();
		} catch {
			// Hors contexte Pinia (tests unitaires)
		}
	}
}
