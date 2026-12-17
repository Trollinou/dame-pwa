import Dexie, { type Table } from 'dexie';
import type {
	ContenuResponse,
	CourseAudienceType,
	OfflineDeviceMode,
	PlaylistItem,
} from '@/types/roi';
import type { MemberAvatarConfig } from '@/utils/eeaProfileUtils';

export const EEA_MEDIA_CACHE_NAME = 'roi-lesson-media-v1';
export const EEA_DB_NAME = 'roi_learning_offline_db';

export interface DeviceAuthMetaRecord {
	key: 'auth';
	deviceUuid: string;
	deviceToken: string;
	mode: OfflineDeviceMode;
	deviceName: string;
	clubPinHash: string | null;
	clubPinSalt: string | null;
	inactivityMinutes: number;
	apiBaseUrl: string;
}

export interface DeviceSyncStateRecord {
	key: 'sync_state';
	catalogVersion: string;
	lastSyncAt: string | null;
	lastServerTime: string | null;
	isLocked: boolean;
	lockReason: string | null;
}

export type DeviceMetaRecord = DeviceAuthMetaRecord | DeviceSyncStateRecord;

export interface OfflineProfileRecord {
	memberId: number;
	nom: string;
	prenom: string;
	displayName: string;
	groups: Array< { id: number; name: string; slug: string } >;
	assignedCourseIds: number[];
	elementsValides: number[];
	progressionMeta: Record< number, { validatedAt: string } >;
	resetWatermarkAt: string | null;
	localOverrideSkippedVideos: number[];
	avatar?: MemberAvatarConfig | null;
	avatarPendingSync?: boolean;
}

export interface OfflineCourseRecord {
	id: number;
	titre: string;
	niveau: number;
	ordre: number;
	sortIndex?: number;
	chapitre_nom: string;
	chapitre_couleur?: string;
	audience_type?: CourseAudienceType;
	target_groups?: number[];
	is_assigned_global: boolean;
	target_members?: number[];
	playlist: PlaylistItem[];
	modified: string;
}

export interface OfflineContentRecord {
	id: number;
	type: string;
	title: string;
	modified: string;
	payload: ContenuResponse;
	mediaUrls: string[];
}

export interface SyncOutboxProgressRecord {
	id?: number;
	clientEventUuid: string;
	memberId: number;
	elementId: number;
	timeSpentSeconds?: number;
	attemptsCount?: number;
	validatedAtClient: string;
	status: 'pending' | 'in_flight';
}

export interface LocalGameRecord {
	clientUuid: string;
	memberId: number;
	difficultyLevel: number;
	hintsCount: number;
	takebacksCount: number;
	durationSeconds: number;
	pgn: string;
	playedAtClient: string;
	syncStatus: 'pending' | 'synced';
	createdAt: string;
}

export class RoiLearningOfflineDb extends Dexie {
	public device_meta!: Table< DeviceMetaRecord, 'auth' | 'sync_state' >;
	public profiles!: Table< OfflineProfileRecord, number >;
	public courses!: Table< OfflineCourseRecord, number >;
	public contents!: Table< OfflineContentRecord, number >;
	public sync_outbox_progress!: Table< SyncOutboxProgressRecord, number >;
	public local_games!: Table< LocalGameRecord, string >;

	public constructor( dbName = EEA_DB_NAME ) {
		super( dbName );
		this.version( 1 ).stores( {
			device_meta: 'key',
			profiles: 'memberId, nom, prenom',
			courses: 'id, niveau, ordre',
			contents: 'id, type, modified',
			sync_outbox_progress:
				'++id, memberId, [memberId+elementId], status',
			local_games: 'clientUuid, memberId, syncStatus, createdAt',
		} );
	}
}

export const offlineDb = new RoiLearningOfflineDb();

export async function purgeAllOfflineData(
	db: RoiLearningOfflineDb = offlineDb
): Promise< void > {
	await db.transaction(
		'rw',
		[
			db.device_meta,
			db.profiles,
			db.courses,
			db.contents,
			db.sync_outbox_progress,
			db.local_games,
		],
		async () => {
			await db.device_meta.clear();
			await db.profiles.clear();
			await db.courses.clear();
			await db.contents.clear();
			await db.sync_outbox_progress.clear();
			await db.local_games.clear();
		}
	);

	if ( typeof caches !== 'undefined' ) {
		await caches.delete( EEA_MEDIA_CACHE_NAME );
	}
}
