import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
	RoiLearningOfflineDb,
	type OfflineProfileRecord,
} from '@/services/offline/db';
import { OfflineIndexedDbProvider } from '@/services/learning/OfflineIndexedDbProvider';

describe( 'OfflineIndexedDbProvider', () => {
	let db: RoiLearningOfflineDb;
	let provider: OfflineIndexedDbProvider;
	let currentProfile: OfflineProfileRecord;

	beforeEach( async () => {
		db = new RoiLearningOfflineDb( `test_eea_${ Math.random() }` );
		currentProfile = {
			memberId: 42,
			nom: 'Dupont',
			prenom: 'Léo',
			displayName: 'Léo Dupont',
			groups: [ { id: 1, name: 'Débutants', slug: 'debutants' } ],
			assignedCourseIds: [ 102 ],
			elementsValides: [ 10 ],
			progressionMeta: {},
			resetWatermarkAt: null,
			localOverrideSkippedVideos: [],
		};

		await db.profiles.put( currentProfile );
		await db.courses.bulkPut( [
			{
				id: 101,
				titre: 'Les bases',
				niveau: 1,
				ordre: 1,
				chapitre_nom: 'Découverte',
				is_assigned_global: false,
				playlist: [
					{
						id: 10,
						titre: 'Leçon 1',
						type: 'roi_lecon',
						modified: '2026-01-01T00:00:00Z',
					},
					{
						id: 11,
						titre: 'Vidéo 1',
						type: 'roi_video',
						modified: '2026-01-01T00:00:00Z',
					},
				],
				modified: '2026-01-01T00:00:00Z',
			},
			{
				id: 102,
				titre: 'Tactique avancée',
				niveau: 2,
				ordre: 2,
				chapitre_nom: 'Tactique',
				is_assigned_global: false,
				playlist: [],
				modified: '2026-01-01T00:00:00Z',
			},
		] );

		provider = new OfflineIndexedDbProvider( {
			db,
			getSessionProfile: () => currentProfile,
		} );
	} );

	afterEach( async () => {
		await db.delete();
	} );

	it( 'annote correctement les cours assignés pour le profil actif', async () => {
		const parcours = await provider.getParcours( '42' );
		expect( parcours ).toHaveLength( 2 );
		expect( parcours[ 0 ]?.is_assigned ).toBe( false );
		expect( parcours[ 1 ]?.is_assigned ).toBe( true );
		expect( parcours[ 1 ]?.unlocked_by_assignment ).toBe( true );
	} );

	it( 'valide un élément localement et empile dans sync_outbox_progress', async () => {
		const updated = await provider.validerElement( '42', {
			elementId: 12,
			timeSpentSeconds: 18,
			attemptsCount: 2,
		} );

		expect( updated ).toEqual( [ 10, 12 ] );

		const outbox = await db.sync_outbox_progress.toArray();
		expect( outbox ).toHaveLength( 1 );
		expect( outbox[ 0 ]?.memberId ).toBe( 42 );
		expect( outbox[ 0 ]?.elementId ).toBe( 12 );
		expect( outbox[ 0 ]?.status ).toBe( 'pending' );
		expect( outbox[ 0 ]?.clientEventUuid ).toBeTruthy();
	} );

	it( 'permet de contourner une vidéo hors-ligne sans créer de validation serveur', async () => {
		await provider.skipVideoLocally( '42', 11 );
		expect( provider.isElementLocallySkipped( '42', 11 ) ).toBe( true );

		const outbox = await db.sync_outbox_progress.toArray();
		expect( outbox ).toHaveLength( 0 );
	} );

	it( 'enregistre les parties en local_games avec statut pending', async () => {
		const res = await provider.saveGame( '42', {
			member_id: 42,
			difficulty_level: 1200,
			hints_count: 1,
			takebacks_count: 0,
			duration: 120,
			pgn: '1. e4 e5 2. Nf3 Nc6 *',
		} );

		expect( res.synced ).toBe( false );
		const localGames = await provider.getLocalGames( '42' );
		expect( localGames ).toHaveLength( 1 );
		expect( localGames[ 0 ]?.pgn ).toBe( '1. e4 e5 2. Nf3 Nc6 *' );
	} );

	it( 'trie les cours par niveau, chapitre puis ordre même sans sortIndex', async () => {
		await db.courses.clear();
		await db.courses.bulkPut( [
			{
				id: 301,
				titre: 'Niveau 2 Cours 1',
				niveau: 2,
				ordre: 1,
				chapitre_nom: 'Matérialité',
				is_assigned_global: false,
				playlist: [],
				modified: '',
			},
			{
				id: 201,
				titre: 'Activité Cours 1',
				niveau: 1,
				ordre: 1,
				chapitre_nom: 'Activité des Pièces',
				is_assigned_global: false,
				playlist: [],
				modified: '',
			},
			{
				id: 102,
				titre: 'Matérialité Cours 2',
				niveau: 1,
				ordre: 2,
				chapitre_nom: 'Matérialité',
				is_assigned_global: false,
				playlist: [],
				modified: '',
			},
			{
				id: 101,
				titre: 'Matérialité Cours 1',
				niveau: 1,
				ordre: 1,
				chapitre_nom: 'Matérialité',
				is_assigned_global: false,
				playlist: [],
				modified: '',
			},
		] );

		const parcours = await provider.getParcours( '42' );
		expect( parcours.map( ( c ) => c.id ) ).toEqual( [
			101,
			102,
			201,
			301,
		] );
	} );

	it( 'filtre les cours restreints selon les groupes et identifiant du profil actif', async () => {
		await db.courses.bulkPut( [
			{
				id: 401,
				titre: 'Cours restreint autre élève',
				niveau: 1,
				ordre: 3,
				chapitre_nom: 'Matérialité',
				audience_type: 'restricted',
				target_groups: [ 99 ],
				target_members: [ 999 ],
				is_assigned_global: true,
				playlist: [],
				modified: '',
			},
			{
				id: 402,
				titre: 'Cours restreint groupe élève',
				niveau: 1,
				ordre: 4,
				chapitre_nom: 'Matérialité',
				audience_type: 'restricted',
				target_groups: [ 1 ],
				target_members: [],
				is_assigned_global: false,
				playlist: [],
				modified: '',
			},
		] );

		const parcours = await provider.getParcours( '42' );
		const ids = parcours.map( ( c ) => c.id );
		expect( ids ).not.toContain( 401 );
		expect( ids ).toContain( 402 );
		const coursGroupe = parcours.find( ( c ) => c.id === 402 );
		expect( coursGroupe?.is_assigned ).toBe( true );
		expect( coursGroupe?.unlocked_by_assignment ).toBe( true );
	} );
} );
