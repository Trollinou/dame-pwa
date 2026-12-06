import type {
	ContenuBatchResponse,
	CoursItem,
	DeviceActivateResponse,
	DeviceManifestResponse,
	DevicePairResponse,
	OfflineDeviceMode,
	OfflineDeviceProfilesResponse,
	OfflineGamePushItem,
	OfflineGamesBatchResponse,
	OfflineProgressBatchResponse,
	OfflineProgressPushItem,
} from '@/types/roi';
import {
	offlineDb,
	purgeAllOfflineData,
	type DeviceAuthMetaRecord,
	type OfflineContentRecord,
	type OfflineCourseRecord,
	type OfflineProfileRecord,
	type RoiLearningOfflineDb,
} from './db';
import { cacheLessonMediaUrls, garbageCollectMedia } from './mediaCache';
import { hashClubPin } from './pinCrypto';
import { encodeBase64Utf8 } from '@/stores/auth/jwtService';
import type { MemberAvatarConfig } from '@/utils/eeaProfileUtils';

const RESUME_SYNC_STORAGE_KEY = 'roi_learn_resume_sync';
const RESUME_SYNC_TTL_MS = 3 * 60 * 1000;
const PROGRESS_BATCH_SIZE = 200;
const GAMES_BATCH_SIZE = 50;
const CONTENT_BATCH_SIZE = 50;

export interface ResumeSyncToken {
	resumePull: true;
	pinVerifiedUntil: number;
	expectedServerCatalogVersion: string;
}

export interface SyncPreviewSummary {
	manifest: DeviceManifestResponse;
	pendingProgressCount: number;
	pendingGamesCount: number;
	pendingAvatarsCount: number;
	localAppVersion: string;
	remoteAppVersion: string | null;
	hasAppUpdate: boolean;
	isAppVersionBlocked: boolean;
	swRegistration: ServiceWorkerRegistration | null;
}

export type SyncProgressStep =
	| 'push'
	| 'app_update'
	| 'pull_catalog'
	| 'cache_media'
	| 'finalize';

export interface SyncProgressEvent {
	step: SyncProgressStep;
	stepIndex: number;
	totalSteps: number;
	message: string;
}

export class DeviceRevokedError extends Error {
	public readonly code: 'ROI_DEVICE_REVOKED' | 'ROI_SUBSCRIPTION_EXPIRED';
	public readonly allowFinalFlush: boolean;

	public constructor(
		code: 'ROI_DEVICE_REVOKED' | 'ROI_SUBSCRIPTION_EXPIRED',
		allowFinalFlush: boolean,
		message: string
	) {
		super( message );
		this.name = 'DeviceRevokedError';
		this.code = code;
		this.allowFinalFlush = allowFinalFlush;
	}
}

export function compareSemver( a: string, b: string ): number {
	const parse = ( v: string ): number[] =>
		v
			.replace( /^v/i, '' )
			.split( '.' )
			.map( ( n ) => parseInt( n, 10 ) || 0 );
	const pa = parse( a );
	const pb = parse( b );
	const len = Math.max( pa.length, pb.length );
	for ( let i = 0; i < len; i++ ) {
		const va = pa[ i ] ?? 0;
		const vb = pb[ i ] ?? 0;
		if ( va > vb ) {
			return 1;
		}
		if ( va < vb ) {
			return -1;
		}
	}
	return 0;
}

export function resolveApiOrigin( explicitOrigin?: string ): string {
	if ( explicitOrigin ) {
		return explicitOrigin.replace( /\/+$/, '' );
	}
	if ( import.meta.env.VITE_API_BASE_URL ) {
		const base = String( import.meta.env.VITE_API_BASE_URL ).replace(
			/\/+$/,
			''
		);
		return base.endsWith( '/wp-json' )
			? base.slice( 0, -'/wp-json'.length )
			: base;
	}
	if ( typeof window !== 'undefined' && window.location?.origin ) {
		return window.location.origin;
	}
	return '';
}

async function fetchWithTimeout(
	url: string,
	options: RequestInit = {},
	timeoutMs = 15000
): Promise< Response > {
	const controller = new AbortController();
	const timer = setTimeout( () => controller.abort(), timeoutMs );
	try {
		return await fetch( url, {
			...options,
			signal: controller.signal,
		} );
	} finally {
		clearTimeout( timer );
	}
}

export class SyncEngine {
	private readonly db: RoiLearningOfflineDb;
	private readonly localAppVersion: string;

	public constructor(
		db: RoiLearningOfflineDb = offlineDb,
		localAppVersion?: string
	) {
		this.db = db;
		this.localAppVersion =
			localAppVersion ??
			( typeof __APP_VERSION__ !== 'undefined'
				? __APP_VERSION__
				: '1.0.0' );
	}

	private async getAuthMetaOrThrow(): Promise< DeviceAuthMetaRecord > {
		const meta = await this.db.device_meta.get( 'auth' );
		if ( ! meta || meta.key !== 'auth' || ! meta.deviceToken ) {
			throw new Error( "L'appareil n'est pas activé." );
		}
		return meta;
	}

	private buildDeviceHeaders(
		meta: DeviceAuthMetaRecord
	): Record< string, string > {
		return {
			'Content-Type': 'application/json',
			'X-ROI-Device-Token': meta.deviceToken,
			'X-ROI-Device-Id': meta.deviceUuid,
		};
	}

	private async handleRevocationIfAny(
		response: Response
	): Promise< void > {
		if ( response.status !== 403 ) {
			return;
		}
		const body = ( await response
			.clone()
			.json()
			.catch( () => ( {} ) ) ) as {
			code?: string;
			message?: string;
			data?: { allow_final_flush?: boolean };
		};

		if (
			body.code === 'ROI_DEVICE_REVOKED' ||
			body.code === 'ROI_SUBSCRIPTION_EXPIRED'
		) {
			const allowFinalFlush = Boolean( body.data?.allow_final_flush );
			if ( ! allowFinalFlush ) {
				await purgeAllOfflineData( this.db );
				await this.db.device_meta.put( {
					key: 'sync_state',
					catalogVersion: '',
					lastSyncAt: null,
					lastServerTime: null,
					isLocked: true,
					lockReason:
						body.message ||
						( body.code === 'ROI_DEVICE_REVOKED'
							? 'Appareil révoqué par le club.'
							: 'Adhésion expirée.' ),
				} );
			}
			throw new DeviceRevokedError(
				body.code,
				allowFinalFlush,
				body.message || 'Accès appareil révoqué ou expiré.'
			);
		}
	}

	public async activateWithWpCredentials( params: {
		username: string;
		password: string;
		deviceName: string;
		requestedMode?: OfflineDeviceMode;
		clubPin?: string;
		apiOrigin?: string;
	} ): Promise< DeviceAuthMetaRecord > {
		const origin = resolveApiOrigin( params.apiOrigin );
		const trimmedUser = params.username.trim();
		const authPayload: Record< string, string > = {
			password: encodeBase64Utf8( params.password ),
		};
		if ( trimmedUser.includes( '@' ) ) {
			authPayload.email = trimmedUser;
		} else {
			authPayload.username = trimmedUser;
		}

		const authResp = await fetchWithTimeout(
			`${ origin }/wp-json/simple-jwt-login/v1/auth`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify( authPayload ),
			}
		);

		const authJson = ( await authResp.json().catch( () => ( {} ) ) ) as {
			success?: boolean;
			data?: {
				jwt?: string;
				message?: string;
				two_factor_required?: boolean;
			};
			message?: string;
		};
		if ( authJson.data?.two_factor_required ) {
			throw new Error(
				"La double authentification (2FA) est activée sur ce compte. Utilise un code d'appairage Club pour activer ce poste."
			);
		}
		const jwt = authJson.data?.jwt;
		if ( ! authResp.ok || ! jwt ) {
			throw new Error(
				authJson.data?.message ||
					authJson.message ||
					'Identifiants WordPress invalides.'
			);
		}

		// Le JWT reste uniquement en variable locale pour l'appel /devices/activate puis est détruit.
		const activateResp = await fetchWithTimeout(
			`${ origin }/wp-json/roi/v1/devices/activate`,
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${ jwt }`,
				},
				body: JSON.stringify( {
					device_name: params.deviceName,
					requested_mode: params.requestedMode,
				} ),
			}
		);

		if ( ! activateResp.ok ) {
			const errJson = ( await activateResp
				.json()
				.catch( () => ( {} ) ) ) as { message?: string };
			throw new Error(
				errJson.message || "Échec de l'activation de l'appareil."
			);
		}

		const data = ( await activateResp.json() ) as DeviceActivateResponse;
		let clubPinHash: string | null = null;
		let clubPinSalt: string | null = null;
		if ( data.mode === 'club' && params.clubPin ) {
			const hashed = await hashClubPin( params.clubPin );
			clubPinHash = hashed.hash;
			clubPinSalt = hashed.salt;
		}

		const authMeta: DeviceAuthMetaRecord = {
			key: 'auth',
			deviceUuid: data.device_uuid,
			deviceToken: data.device_token,
			mode: data.mode,
			deviceName: params.deviceName,
			clubPinHash,
			clubPinSalt,
			inactivityMinutes: 15,
			apiBaseUrl: `${ origin }/wp-json`,
		};

		await this.db.device_meta.put( authMeta );
		await this.db.device_meta.put( {
			key: 'sync_state',
			catalogVersion: '',
			lastSyncAt: null,
			lastServerTime: null,
			isLocked: false,
			lockReason: null,
		} );
		return authMeta;
	}

	public async activateWithPairingCode( params: {
		pairingCode: string;
		deviceName: string;
		clubPin: string;
		apiOrigin?: string;
	} ): Promise< DeviceAuthMetaRecord > {
		const origin = resolveApiOrigin( params.apiOrigin );
		const resp = await fetchWithTimeout(
			`${ origin }/wp-json/roi/v1/devices/pair`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify( {
					pairing_code: params.pairingCode.trim().toUpperCase(),
					device_name: params.deviceName,
				} ),
			}
		);

		if ( ! resp.ok ) {
			const errJson = ( await resp.json().catch( () => ( {} ) ) ) as {
				message?: string;
			};
			throw new Error(
				errJson.message || "Code d'appairage invalide ou expiré."
			);
		}

		const data = ( await resp.json() ) as DevicePairResponse;
		const { hash, salt } = await hashClubPin( params.clubPin );

		const authMeta: DeviceAuthMetaRecord = {
			key: 'auth',
			deviceUuid: data.device_uuid,
			deviceToken: data.device_token,
			mode: data.mode,
			deviceName: params.deviceName,
			clubPinHash: hash,
			clubPinSalt: salt,
			inactivityMinutes: 15,
			apiBaseUrl: `${ origin }/wp-json`,
		};

		await this.db.device_meta.put( authMeta );
		await this.db.device_meta.put( {
			key: 'sync_state',
			catalogVersion: '',
			lastSyncAt: null,
			lastServerTime: null,
			isLocked: false,
			lockReason: null,
		} );
		return authMeta;
	}

	public async prepareSync(): Promise< SyncPreviewSummary > {
		const auth = await this.getAuthMetaOrThrow();
		const syncState = await this.db.device_meta.get( 'sync_state' );
		const sinceCatalog =
			syncState && syncState.key === 'sync_state'
				? syncState.catalogVersion
				: '';

		const pendingProgressCount = await this.db.sync_outbox_progress
			.where( 'status' )
			.equals( 'pending' )
			.count();
		const pendingGamesCount = await this.db.local_games
			.where( 'syncStatus' )
			.equals( 'pending' )
			.count();
		const pendingAvatarsCount = ( await this.db.profiles.toArray() ).filter(
			( p ) => p.avatarPendingSync
		).length;

		const url = `${ auth.apiBaseUrl }/roi/v1/devices/manifest?since_catalog=${ encodeURIComponent(
			sinceCatalog
		) }`;
		const resp = await fetchWithTimeout( url, {
			method: 'GET',
			headers: this.buildDeviceHeaders( auth ),
			cache: 'no-store',
		} );

		await this.handleRevocationIfAny( resp );

		if ( ! resp.ok ) {
			throw new Error(
				`Impossible de vérifier le manifeste (${ resp.status }).`
			);
		}

		const manifest = ( await resp.json() ) as DeviceManifestResponse;

		if ( manifest.device_status !== 'active' ) {
			const code =
				manifest.device_status === 'revoked'
					? 'ROI_DEVICE_REVOKED'
					: 'ROI_SUBSCRIPTION_EXPIRED';
			if ( ! manifest.allow_final_flush ) {
				await purgeAllOfflineData( this.db );
			}
			throw new DeviceRevokedError(
				code,
				manifest.allow_final_flush,
				manifest.device_status === 'revoked'
					? 'Cet appareil a été révoqué.'
					: 'Adhésion expirée.'
			);
		}

		// Vérification version.json et Service Worker (sans activation)
		let remoteAppVersion: string | null = null;
		let swRegistration: ServiceWorkerRegistration | null = null;
		let hasSwWaiting = false;

		try {
			const versionResp = await fetchWithTimeout(
				'./version.json',
				{ cache: 'no-store' },
				5000
			);
			if ( versionResp.ok ) {
				const vJson = ( await versionResp.json() ) as {
					version?: string;
				};
				if ( vJson.version ) {
					remoteAppVersion = vJson.version;
				}
			}
		} catch {
			// Ignorer si version.json inaccessible
		}

		if (
			typeof navigator !== 'undefined' &&
			'serviceWorker' in navigator
		) {
			try {
				const reg = await navigator.serviceWorker.getRegistration();
				if ( reg ) {
					swRegistration = reg;
					await reg.update().catch( () => {} );
					hasSwWaiting = Boolean( reg.waiting || reg.installing );
				}
			} catch {
				// Ignorer
			}
		}

		const hasNewerRemoteVersion = Boolean(
			remoteAppVersion &&
				compareSemver( remoteAppVersion, this.localAppVersion ) > 0
		);
		const hasAppUpdate = hasNewerRemoteVersion || hasSwWaiting;

		const minReq = manifest.min_required_app_version || '0.0.0';
		const effectiveTargetVersion = remoteAppVersion || this.localAppVersion;
		const isAppVersionBlocked =
			compareSemver( effectiveTargetVersion, minReq ) < 0;

		return {
			manifest,
			pendingProgressCount,
			pendingGamesCount,
			pendingAvatarsCount,
			localAppVersion: this.localAppVersion,
			remoteAppVersion,
			hasAppUpdate,
			isAppVersionBlocked,
			swRegistration,
		};
	}

	public async executeSync(
		preview: SyncPreviewSummary,
		onProgress?: ( _event: SyncProgressEvent ) => void
	): Promise< void > {
		const auth = await this.getAuthMetaOrThrow();

		if ( preview.isAppVersionBlocked ) {
			throw new Error(
				`Une mise à jour applicative minimale (${ preview.manifest.min_required_app_version }) est requise mais non encore disponible.`
			);
		}

		// Étape 1 : Push progressions et parties
		onProgress?.( {
			step: 'push',
			stepIndex: 1,
			totalSteps: 4,
			message: 'Envoi des progressions et parties...',
		} );
		await this.pushOutboxProgress( auth );
		await this.pushLocalGames( auth );
		await this.pushProfileAvatars( auth );

		// Étape 2 : Bascule Service Worker si mise à jour applicative en attente
		if ( preview.hasAppUpdate && preview.swRegistration ) {
			const swReg = preview.swRegistration;
			const targetWorker =
				swReg.waiting ||
				( await this.waitForInstallingWorker( swReg ) );
			if ( targetWorker ) {
				onProgress?.( {
					step: 'app_update',
					stepIndex: 1,
					totalSteps: 4,
					message: "Application de la mise à jour de l'application...",
				} );
				this.writeResumeToken(
					preview.manifest.server_catalog_version
				);
				await this.activateWaitingWorkerAndReload( targetWorker );
				return;
			}
		}

		// Étape 3 & 4 : Pull + Médias + Transaction Dexie
		await this.pullCatalogAndFinalize(
			auth,
			preview.manifest,
			onProgress
		);
	}

	public async resumePullIfNeeded(
		onProgress?: ( _event: SyncProgressEvent ) => void
	): Promise< boolean > {
		if ( typeof sessionStorage === 'undefined' ) {
			return false;
		}
		const raw = sessionStorage.getItem( RESUME_SYNC_STORAGE_KEY );
		if ( ! raw ) {
			return false;
		}
		sessionStorage.removeItem( RESUME_SYNC_STORAGE_KEY );

		let token: ResumeSyncToken;
		try {
			token = JSON.parse( raw ) as ResumeSyncToken;
		} catch {
			return false;
		}

		if ( ! token.resumePull || Date.now() > token.pinVerifiedUntil ) {
			return false;
		}

		const preview = await this.prepareSync();
		const auth = await this.getAuthMetaOrThrow();
		await this.pullCatalogAndFinalize(
			auth,
			preview.manifest,
			onProgress
		);
		return true;
	}

	private writeResumeToken( expectedServerCatalogVersion: string ): void {
		if ( typeof sessionStorage === 'undefined' ) {
			return;
		}
		const token: ResumeSyncToken = {
			resumePull: true,
			pinVerifiedUntil: Date.now() + RESUME_SYNC_TTL_MS,
			expectedServerCatalogVersion,
		};
		sessionStorage.setItem(
			RESUME_SYNC_STORAGE_KEY,
			JSON.stringify( token )
		);
	}

	private async waitForInstallingWorker(
		reg: ServiceWorkerRegistration
	): Promise< ServiceWorker | null > {
		if ( reg.waiting ) {
			return reg.waiting;
		}
		const installing = reg.installing;
		if ( ! installing ) {
			return null;
		}
		return new Promise( ( resolve ) => {
			const timeout = setTimeout( () => resolve( reg.waiting ), 20000 );
			installing.addEventListener( 'statechange', () => {
				if ( installing.state === 'installed' ) {
					clearTimeout( timeout );
					resolve( reg.waiting || installing );
				} else if ( installing.state === 'redundant' ) {
					clearTimeout( timeout );
					resolve( null );
				}
			} );
		} );
	}

	private async activateWaitingWorkerAndReload(
		worker: ServiceWorker
	): Promise< void > {
		if (
			typeof navigator === 'undefined' ||
			! ( 'serviceWorker' in navigator )
		) {
			return;
		}
		await new Promise< void >( ( resolve ) => {
			navigator.serviceWorker.addEventListener(
				'controllerchange',
				() => {
					window.location.reload();
					resolve();
				},
				{ once: true }
			);
			worker.postMessage( { type: 'SKIP_WAITING' } );
		} );
	}

	public async pushOutboxProgress(
		authOverride?: DeviceAuthMetaRecord
	): Promise< void > {
		const auth = authOverride ?? ( await this.getAuthMetaOrThrow() );
		const pending = await this.db.sync_outbox_progress
			.where( 'status' )
			.equals( 'pending' )
			.toArray();

		if ( pending.length === 0 ) {
			return;
		}

		for ( let i = 0; i < pending.length; i += PROGRESS_BATCH_SIZE ) {
			const chunk = pending.slice( i, i + PROGRESS_BATCH_SIZE );
			const events: OfflineProgressPushItem[] = chunk.map( ( row ) => ( {
				client_event_uuid: row.clientEventUuid,
				member_id: row.memberId,
				element_id: row.elementId,
				time_spent: row.timeSpentSeconds,
				attempts: row.attemptsCount,
				source: auth.mode === 'club' ? 'club' : 'offline',
				validated_at_client: row.validatedAtClient,
			} ) );

			const resp = await fetchWithTimeout(
				`${ auth.apiBaseUrl }/roi/v1/progression`,
				{
					method: 'POST',
					headers: this.buildDeviceHeaders( auth ),
					body: JSON.stringify( { events } ),
				}
			);

			await this.handleRevocationIfAny( resp );

			if ( ! resp.ok ) {
				throw new Error(
					`Échec de l'envoi de progression (${ resp.status }).`
				);
			}

			const data = ( await resp.json() ) as OfflineProgressBatchResponse;
			const ackedUuids = new Set(
				( data.results || [] )
					.filter(
						( r ) =>
							r.status === 'accepted' ||
							r.status === 'duplicate_ignored' ||
							r.status === 'stale_after_reset'
					)
					.map( ( r ) => r.client_event_uuid )
			);

			const idsToDelete = chunk
				.filter(
					( row ) =>
						row.id !== undefined &&
						ackedUuids.has( row.clientEventUuid )
				)
				.map( ( row ) => row.id as number );

			if ( idsToDelete.length > 0 ) {
				await this.db.sync_outbox_progress.bulkDelete( idsToDelete );
			}
		}
	}

	public async pushLocalGames(
		authOverride?: DeviceAuthMetaRecord
	): Promise< void > {
		const auth = authOverride ?? ( await this.getAuthMetaOrThrow() );
		const pending = await this.db.local_games
			.where( 'syncStatus' )
			.equals( 'pending' )
			.toArray();

		if ( pending.length === 0 ) {
			return;
		}

		for ( let i = 0; i < pending.length; i += GAMES_BATCH_SIZE ) {
			const chunk = pending.slice( i, i + GAMES_BATCH_SIZE );
			const games: OfflineGamePushItem[] = chunk.map( ( row ) => ( {
				client_uuid: row.clientUuid,
				member_id: row.memberId,
				difficulty_level: row.difficultyLevel,
				hints_count: row.hintsCount,
				takebacks_count: row.takebacksCount,
				duration: row.durationSeconds,
				pgn: row.pgn,
				played_at_client: row.playedAtClient,
			} ) );

			const resp = await fetchWithTimeout(
				`${ auth.apiBaseUrl }/roi/v1/games`,
				{
					method: 'POST',
					headers: this.buildDeviceHeaders( auth ),
					body: JSON.stringify( { games } ),
				}
			);

			await this.handleRevocationIfAny( resp );

			if ( ! resp.ok ) {
				throw new Error(
					`Échec de l'envoi des parties (${ resp.status }).`
				);
			}

			const data = ( await resp.json() ) as OfflineGamesBatchResponse;
			const ackedUuids = ( data.results || [] )
				.filter(
					( r ) =>
						r.status === 'accepted' ||
						r.status === 'duplicate_ignored'
				)
				.map( ( r ) => r.client_uuid );

			if ( ackedUuids.length > 0 ) {
				await this.db.transaction(
					'rw',
					this.db.local_games,
					async () => {
						for ( const uuid of ackedUuids ) {
							await this.db.local_games.update( uuid, {
								syncStatus: 'synced',
							} );
						}
					}
				);
			}
		}
	}

	public async pushProfileAvatars(
		authOverride?: DeviceAuthMetaRecord
	): Promise< void > {
		const auth = authOverride ?? ( await this.getAuthMetaOrThrow() );
		const pending = ( await this.db.profiles.toArray() ).filter(
			( p ) => p.avatarPendingSync && p.avatar
		);

		if ( pending.length === 0 ) {
			return;
		}

		const resp = await fetchWithTimeout(
			`${ auth.apiBaseUrl }/roi/v1/profiles/avatar`,
			{
				method: 'POST',
				headers: this.buildDeviceHeaders( auth ),
				body: JSON.stringify( {
					avatars: pending.map( ( p ) => ( {
						member_id: p.memberId,
						avatar: p.avatar,
					} ) ),
				} ),
			}
		);

		await this.handleRevocationIfAny( resp );

		// Rétro-compatibilité tant que l'endpoint ROI n'est pas encore déployé
		if (
			resp.status === 404 ||
			resp.status === 405 ||
			resp.status === 501
		) {
			return;
		}

		if ( ! resp.ok ) {
			throw new Error(
				`Échec de l'envoi des avatars (${ resp.status }).`
			);
		}

		const data = ( await resp.json().catch( () => ( {} ) ) ) as {
			results?: Array< { member_id: number; status: string } >;
		};
		const ackedMemberIds = new Set< number >(
			( data.results || [] )
				.filter(
					( r ) =>
						r.status === 'accepted' ||
						r.status === 'ignored_older'
				)
				.map( ( r ) => Number( r.member_id ) )
		);

		const targetIds =
			ackedMemberIds.size > 0
				? Array.from( ackedMemberIds )
				: pending.map( ( p ) => p.memberId );

		if ( targetIds.length > 0 ) {
			await this.db.transaction( 'rw', this.db.profiles, async () => {
				for ( const memberId of targetIds ) {
					await this.db.profiles.update( memberId, {
						avatarPendingSync: false,
					} );
				}
			} );
		}
	}

	private async pullCatalogAndFinalize(
		auth: DeviceAuthMetaRecord,
		manifest: DeviceManifestResponse,
		onProgress?: ( _event: SyncProgressEvent ) => void
	): Promise< void > {
		onProgress?.( {
			step: 'pull_catalog',
			stepIndex: 2,
			totalSteps: 4,
			message: 'Téléchargement des cours et exercices...',
		} );

		// 1. Parcours complet si nécessaire
		let fetchedCourses: CoursItem[] | null = null;
		const existingCourses = await this.db.courses.toArray();
		const hasMissingSortIndex = existingCourses.some(
			( c ) => typeof c.sortIndex !== 'number'
		);
		const shouldPullParcours =
			manifest.delta.full_reset_required ||
			manifest.delta.changed_course_ids.length > 0 ||
			existingCourses.length === 0 ||
			hasMissingSortIndex;

		if ( shouldPullParcours ) {
			const includeAll =
				auth.mode === 'club' ? '?include_all_audiences=1' : '';
			const parcoursResp = await fetchWithTimeout(
				`${ auth.apiBaseUrl }/roi/v1/parcours${ includeAll }`,
				{
					method: 'GET',
					headers: this.buildDeviceHeaders( auth ),
					cache: 'no-store',
				},
				20000
			);
			await this.handleRevocationIfAny( parcoursResp );
			if ( ! parcoursResp.ok ) {
				throw new Error(
					`Échec du téléchargement des parcours (${ parcoursResp.status }).`
				);
			}
			fetchedCourses = ( await parcoursResp.json() ) as CoursItem[];
		}

		// 2. Contenus modifiés / nouveaux par lots de 50
		const contentIdsToFetch = new Set< number >(
			manifest.delta.changed_content_ids
		);
		if ( manifest.delta.full_reset_required && fetchedCourses ) {
			for ( const c of fetchedCourses ) {
				for ( const item of c.playlist || [] ) {
					contentIdsToFetch.add( item.id );
				}
			}
		}

		const idsArray = Array.from( contentIdsToFetch );
		const fetchedContents: OfflineContentRecord[] = [];
		const newMediaUrls: string[] = [];

		for ( let i = 0; i < idsArray.length; i += CONTENT_BATCH_SIZE ) {
			const batchIds = idsArray.slice( i, i + CONTENT_BATCH_SIZE );
			const batchResp = await fetchWithTimeout(
				`${ auth.apiBaseUrl }/roi/v1/contenu?ids=${ batchIds.join(
					','
				) }`,
				{
					method: 'GET',
					headers: this.buildDeviceHeaders( auth ),
					cache: 'no-store',
				},
				25000
			);
			await this.handleRevocationIfAny( batchResp );
			if ( ! batchResp.ok ) {
				throw new Error(
					`Échec du téléchargement des contenus (${ batchResp.status }).`
				);
			}
			const batchData =
				( await batchResp.json() ) as ContenuBatchResponse;
			for ( const item of batchData.items || [] ) {
				const mediaUrls = item.media_urls ?? [];
				newMediaUrls.push( ...mediaUrls );
				fetchedContents.push( {
					id: item.id,
					type: item.post_type,
					title: item.titre,
					modified: item.modified || '',
					payload: item,
					mediaUrls,
				} );
			}
		}

		// 3. Profils minimisés + progressions fusionnées
		const profilesResp = await fetchWithTimeout(
			`${ auth.apiBaseUrl }/roi/v1/progression?scope=device`,
			{
				method: 'GET',
				headers: this.buildDeviceHeaders( auth ),
				cache: 'no-store',
			},
			20000
		);
		await this.handleRevocationIfAny( profilesResp );
		if ( ! profilesResp.ok ) {
			throw new Error(
				`Échec du téléchargement des profils (${ profilesResp.status }).`
			);
		}
		const profilesData =
			( await profilesResp.json() ) as OfflineDeviceProfilesResponse;

		// 4. Mise en cache des images
		onProgress?.( {
			step: 'cache_media',
			stepIndex: 3,
			totalSteps: 4,
			message: 'Mise en cache des images de leçons...',
		} );
		await cacheLessonMediaUrls( newMediaUrls );

		// 5. Transaction Dexie atomique
		onProgress?.( {
			step: 'finalize',
			stepIndex: 4,
			totalSteps: 4,
			message: 'Finalisation de la base locale...',
		} );

		await this.db.transaction(
			'rw',
			[
				this.db.courses,
				this.db.contents,
				this.db.profiles,
				this.db.device_meta,
			],
			async () => {
				if ( fetchedCourses ) {
					if ( manifest.delta.full_reset_required ) {
						await this.db.courses.clear();
					}
					const courseRecords: OfflineCourseRecord[] =
						fetchedCourses.map( ( c, idx ) => ( {
							id: c.id,
							titre: c.titre,
							niveau: c.niveau,
							ordre: c.ordre,
							sortIndex: idx,
							chapitre_nom: c.chapitre_nom,
							chapitre_couleur: c.chapitre_couleur,
							audience_type: c.audience_type,
							target_groups: ( c.target_groups ?? [] ).map(
								Number
							),
							target_members: ( c.target_members ?? [] ).map(
								Number
							),
							is_assigned_global:
								c.audience_type === 'restricted'
									? false
									: Boolean(
											c.is_assigned ||
												c.unlocked_by_assignment
									  ),
							playlist: ( c.playlist || [] ).map( ( item ) => ( {
								...item,
								id: Number( item.id ),
							} ) ),
							modified:
								( c as CoursItem & { modified?: string } )
									.modified || '',
						} ) );
					await this.db.courses.bulkPut( courseRecords );
				}

				if ( manifest.delta.full_reset_required ) {
					await this.db.contents.clear();
				} else if ( manifest.delta.deleted_content_ids.length > 0 ) {
					await this.db.contents.bulkDelete(
						manifest.delta.deleted_content_ids
					);
				}

				if ( fetchedContents.length > 0 ) {
					await this.db.contents.bulkPut( fetchedContents );
				}

				const existingProfiles = await this.db.profiles.toArray();
				const existingMap = new Map(
					existingProfiles.map( ( p ) => [ p.memberId, p ] )
				);
				const incomingIds = new Set< number >();
				const profileRecords: OfflineProfileRecord[] = [];

				for ( const srv of profilesData.profiles || [] ) {
					incomingIds.add( srv.member_id );
					const prev = existingMap.get( srv.member_id );
					const srvWithAvatar = srv as typeof srv & {
						avatar?: MemberAvatarConfig | null;
					};
					let resolvedAvatar: MemberAvatarConfig | null =
						prev?.avatar ?? null;
					let resolvedAvatarPending = Boolean(
						prev?.avatarPendingSync
					);
					if ( ! resolvedAvatarPending ) {
						if (
							srvWithAvatar.avatar !== undefined &&
							srvWithAvatar.avatar !== null
						) {
							resolvedAvatar = srvWithAvatar.avatar;
						}
						resolvedAvatarPending = false;
					}
					profileRecords.push( {
						memberId: srv.member_id,
						nom: srv.nom,
						prenom: srv.prenom,
						displayName: srv.display_name,
						groups: srv.groups || [],
						assignedCourseIds: (
							srv.assigned_course_ids || []
						).map( Number ),
						elementsValides: ( srv.elements_valides || [] ).map(
							Number
						),
						progressionMeta: prev?.progressionMeta ?? {},
						resetWatermarkAt: srv.reset_watermark_at,
						localOverrideSkippedVideos:
							prev?.localOverrideSkippedVideos ?? [],
						avatar: resolvedAvatar,
						avatarPendingSync: resolvedAvatarPending,
					} );
				}

				const profilesToDelete = existingProfiles
					.filter( ( p ) => ! incomingIds.has( p.memberId ) )
					.map( ( p ) => p.memberId );
				if ( profilesToDelete.length > 0 ) {
					await this.db.profiles.bulkDelete( profilesToDelete );
				}
				if ( profileRecords.length > 0 ) {
					await this.db.profiles.bulkPut( profileRecords );
				}

				// catalogVersion mis à jour en tout dernier
				await this.db.device_meta.put( {
					key: 'sync_state',
					catalogVersion: manifest.server_catalog_version,
					lastSyncAt: new Date().toISOString(),
					lastServerTime: manifest.server_time_utc,
					isLocked: false,
					lockReason: null,
				} );
			}
		);

		// 6. Garbage collection des images orphelines
		const allContents = await this.db.contents.toArray();
		const activeMediaUrls = new Set< string >();
		for ( const content of allContents ) {
			for ( const u of content.mediaUrls || [] ) {
				activeMediaUrls.add( u );
			}
		}
		await garbageCollectMedia( activeMediaUrls );
	}
}
