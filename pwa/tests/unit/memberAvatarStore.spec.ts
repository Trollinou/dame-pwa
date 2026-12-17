import { describe, expect, test, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import type { MemberAvatarConfig } from '@/utils/eeaProfileUtils';

const { safeFetchMock, loadPieceSetStyleMock, mockAuthStore } = vi.hoisted(
	() => ( {
		safeFetchMock: vi.fn(),
		loadPieceSetStyleMock: vi.fn(),
		mockAuthStore: {
			isAuthenticated: true,
			isRoiActive: true,
			token: 'test-jwt-token',
		},
	} )
);

vi.mock( '@/utils/safeFetch', () => ( {
	safeFetch: safeFetchMock,
} ) );

vi.mock( '@/stores/auth', () => ( {
	useAuthStore: () => mockAuthStore,
} ) );

vi.mock( '@/composables/core/useChessThemeLoader', () => ( {
	loadPieceSetStyle: loadPieceSetStyleMock,
} ) );

import { useMemberAvatarStore } from '@/stores/memberAvatar';

describe( 'useMemberAvatarStore', () => {
	beforeEach( () => {
		setActivePinia( createPinia() );
		vi.clearAllMocks();
		mockAuthStore.isAuthenticated = true;
		mockAuthStore.isRoiActive = true;
		mockAuthStore.token = 'test-jwt-token';
	} );

	test( 'fetchAvatars populates avatarsByMemberId and preloads piece sets', async () => {
		safeFetchMock.mockResolvedValueOnce(
			new Response(
				JSON.stringify( {
					avatars: {
						'12': {
							piece: 'knight',
							piece_color: 'white',
							piece_set: 'merida',
							bg_color: 'emerald',
							updated_at: '2026-12-06T10:00:00.000Z',
						},
						'15': null,
					},
				} ),
				{ status: 200 }
			)
		);

		const store = useMemberAvatarStore();
		await store.fetchAvatars();

		expect( safeFetchMock ).toHaveBeenCalledTimes( 1 );
		expect( store.getAvatar( 12 ) ).toEqual( {
			piece: 'knight',
			piece_color: 'white',
			piece_set: 'merida',
			bg_color: 'emerald',
			updated_at: '2026-12-06T10:00:00.000Z',
		} );
		expect( store.getAvatar( 15 ) ).toBeNull();
		expect( loadPieceSetStyleMock ).toHaveBeenCalledWith( 'merida' );
	} );

	test( 'fetchAvatars handles 404 gracefully and avoids redundant calls', async () => {
		safeFetchMock.mockResolvedValueOnce(
			new Response( JSON.stringify( { code: 'rest_no_route' } ), {
				status: 404,
			} )
		);

		const store = useMemberAvatarStore();
		const res1 = await store.fetchAvatars();
		const res2 = await store.fetchAvatars();

		expect( res1 ).toEqual( {} );
		expect( res2 ).toEqual( {} );
		expect( store.isEndpointAvailable ).toBe( false );
		expect( safeFetchMock ).toHaveBeenCalledTimes( 1 );
	} );

	test( 'fetchAvatars is a no-op when isRoiActive is false', async () => {
		mockAuthStore.isRoiActive = false;
		const store = useMemberAvatarStore();
		const res = await store.fetchAvatars();

		expect( res ).toEqual( {} );
		expect( safeFetchMock ).not.toHaveBeenCalled();
	} );

	test( 'saveAvatar posts payload, updates store on accepted, and throws on forbidden', async () => {
		const avatar: MemberAvatarConfig = {
			piece: 'queen',
			piece_color: 'black',
			piece_set: 'cardinal',
			bg_color: 'violet',
		};

		safeFetchMock.mockResolvedValueOnce(
			new Response(
				JSON.stringify( {
					results: [ { member_id: 42, status: 'accepted' } ],
				} ),
				{ status: 200 }
			)
		);

		const store = useMemberAvatarStore();
		await store.saveAvatar( 42, avatar );

		expect( safeFetchMock ).toHaveBeenCalledTimes( 1 );
		const saved = store.getAvatar( 42 );
		expect( saved ).toMatchObject( avatar );
		expect( saved?.updated_at ).toBeTruthy();
		expect( loadPieceSetStyleMock ).toHaveBeenCalledWith( 'cardinal' );

		safeFetchMock.mockResolvedValueOnce(
			new Response(
				JSON.stringify( {
					results: [ { member_id: 99, status: 'forbidden' } ],
				} ),
				{ status: 200 }
			)
		);

		await expect( store.saveAvatar( 99, avatar ) ).rejects.toThrow(
			/autorisé/i
		);
		expect( store.getAvatar( 99 ) ).toBeNull();
	} );

	test( 'clearData resets all cached avatars and flags', async () => {
		safeFetchMock.mockResolvedValueOnce(
			new Response(
				JSON.stringify( {
					profiles: [
						{
							member_id: 7,
							avatar: {
								piece: 'rook',
								piece_color: 'white',
								piece_set: 'alpha',
								bg_color: 'amber',
							},
						},
					],
				} ),
				{ status: 200 }
			)
		);

		const store = useMemberAvatarStore();
		await store.fetchAvatars();
		expect( store.getAvatar( 7 ) ).not.toBeNull();

		store.clearData();
		expect( store.getAvatar( 7 ) ).toBeNull();
		expect( store.hasLoaded ).toBe( false );
		expect( store.isEndpointAvailable ).toBe( true );
	} );
} );
