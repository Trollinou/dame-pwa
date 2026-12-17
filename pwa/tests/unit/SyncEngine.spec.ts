import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RoiLearningOfflineDb } from '@/services/offline/db';
import {
	SyncEngine,
	DeviceRevokedError,
} from '@/services/offline/SyncEngine';

describe( 'SyncEngine', () => {
	let db: RoiLearningOfflineDb;
	let engine: SyncEngine;

	beforeEach( async () => {
		db = new RoiLearningOfflineDb( `test_sync_${ Math.random() }` );
		engine = new SyncEngine( db, '1.14.8' );

		await db.device_meta.put( {
			key: 'auth',
			deviceUuid: 'dev-uuid-1',
			deviceToken: 'roi_dt_secret',
			mode: 'club',
			deviceName: 'PC Salle 1',
			clubPinHash: 'hash',
			clubPinSalt: 'salt',
			inactivityMinutes: 15,
			apiBaseUrl: 'https://example.test/wp-json',
		} );
		await db.device_meta.put( {
			key: 'sync_state',
			catalogVersion: 'cat-v1',
			lastSyncAt: null,
			lastServerTime: null,
			isLocked: false,
			lockReason: null,
		} );
	} );

	afterEach( async () => {
		vi.restoreAllMocks();
		await db.delete();
	} );

	it( 'exécute Phase 1 (manifeste) puis Phase 2 (push + pull atomique)', async () => {
		await db.sync_outbox_progress.add( {
			clientEventUuid: 'evt-1',
			memberId: 42,
			elementId: 10,
			validatedAtClient: '2026-12-01T10:00:00Z',
			status: 'pending',
		} );
		await db.local_games.put( {
			clientUuid: 'game-1',
			memberId: 42,
			difficultyLevel: 1200,
			hintsCount: 0,
			takebacksCount: 0,
			durationSeconds: 90,
			pgn: '1. e4 e5 *',
			playedAtClient: '2026-12-01T10:05:00Z',
			syncStatus: 'pending',
			createdAt: '2026-12-01T10:05:00Z',
		} );

		const fetchMock = vi.fn( async ( input: RequestInfo | URL ) => {
			const url = String( input );
			if ( url.includes( '/devices/manifest' ) ) {
				return new Response(
					JSON.stringify( {
						device_status: 'active',
						allow_final_flush: false,
						mode: 'club',
						current_season: '2026-2027',
						min_required_app_version: '1.14.0',
						server_catalog_version: 'cat-v2',
						server_time_utc: '2026-12-02T10:00:00Z',
						delta: {
							full_reset_required: false,
							changed_course_ids: [ 1 ],
							changed_content_ids: [ 10 ],
							deleted_content_ids: [],
							media_urls_count: 0,
							estimated_payload_kb: 12,
						},
					} ),
					{ status: 200 }
				);
			}
			if ( url.includes( 'version.json' ) ) {
				return new Response(
					JSON.stringify( { version: '1.14.8' } ),
					{ status: 200 }
				);
			}
			if ( url.includes( '/roi/v1/progression' ) && ! url.includes( 'scope=device' ) ) {
				return new Response(
					JSON.stringify( {
						results: [
							{ client_event_uuid: 'evt-1', status: 'accepted' },
						],
					} ),
					{ status: 200 }
				);
			}
			if ( url.includes( '/roi/v1/games' ) ) {
				return new Response(
					JSON.stringify( {
						results: [
							{
								client_uuid: 'game-1',
								status: 'accepted',
								id: 99,
							},
						],
					} ),
					{ status: 200 }
				);
			}
			if ( url.includes( '/roi/v1/parcours' ) ) {
				return new Response(
					JSON.stringify( [
						{
							id: 1,
							titre: 'Cours 1',
							niveau: 1,
							ordre: 1,
							chapitre_nom: 'Bases',
							playlist: [],
							modified: '2026-12-02T09:00:00Z',
						},
					] ),
					{ status: 200 }
				);
			}
			if ( url.includes( '/roi/v1/contenu?ids=10' ) ) {
				return new Response(
					JSON.stringify( {
						items: [
							{
								id: 10,
								post_type: 'roi_lecon',
								titre: 'Leçon 1',
								contenu_html: '<p>Bonjour</p>',
								media_urls: [],
							},
						],
						missing_ids: [],
					} ),
					{ status: 200 }
				);
			}
			if ( url.includes( '/roi/v1/progression?scope=device' ) ) {
				return new Response(
					JSON.stringify( {
						profiles: [
							{
								member_id: 42,
								nom: 'Dupont',
								prenom: 'Léo',
								display_name: 'Léo Dupont',
								groups: [],
								assigned_course_ids: [],
								elements_valides: [ 10 ],
								reset_watermark_at: null,
							},
						],
					} ),
					{ status: 200 }
				);
			}
			return new Response( '{}', { status: 404 } );
		} );

		vi.stubGlobal( 'fetch', fetchMock );

		const preview = await engine.prepareSync();
		expect( preview.pendingProgressCount ).toBe( 1 );
		expect( preview.pendingGamesCount ).toBe( 1 );
		expect( preview.manifest.server_catalog_version ).toBe( 'cat-v2' );

		await engine.executeSync( preview );

		expect( await db.sync_outbox_progress.count() ).toBe( 0 );
		const syncedGame = await db.local_games.get( 'game-1' );
		expect( syncedGame?.syncStatus ).toBe( 'synced' );

		const syncState = await db.device_meta.get( 'sync_state' );
		expect(
			syncState && syncState.key === 'sync_state'
				? syncState.catalogVersion
				: ''
		).toBe( 'cat-v2' );
	} );

	it( 'verrouille et purge atomiquement la base sur 403 ROI_DEVICE_REVOKED', async () => {
		await db.courses.put( {
			id: 1,
			titre: 'Cours',
			niveau: 1,
			ordre: 1,
			chapitre_nom: 'Bases',
			is_assigned_global: false,
			playlist: [],
			modified: '',
		} );

		vi.stubGlobal(
			'fetch',
			vi.fn( async () =>
				new Response(
					JSON.stringify( {
						code: 'ROI_DEVICE_REVOKED',
						message: 'Poste révoqué.',
						data: { allow_final_flush: false },
					} ),
					{ status: 403 }
				)
			)
		);

		await expect( engine.prepareSync() ).rejects.toBeInstanceOf(
			DeviceRevokedError
		);
		expect( await db.courses.count() ).toBe( 0 );
		expect( await db.device_meta.get( 'auth' ) ).toBeUndefined();
		const syncState = await db.device_meta.get( 'sync_state' );
		expect(
			syncState && syncState.key === 'sync_state'
				? syncState.isLocked
				: false
		).toBe( true );
	} );
} );
