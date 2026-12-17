import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import { createApp } from 'vue';
import { setActivePinia, createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { alertController } from '@ionic/vue';
import { ERROR_CODES } from 'simple-jwt-login';
import { queryClient } from '@/queryClient';
import { useAuthStore } from '@/stores/auth';
import router from '@/router';

describe( 'useAuthStore — SDK 1.2.0 & 2FA', () => {
	let app: ReturnType< typeof createApp >;
	let alertCreateSpy: ReturnType< typeof vi.spyOn >;

	beforeEach( () => {
		const pinia = createPinia();
		app = createApp( {} );
		app.use( pinia );
		app.use( VueQueryPlugin, { queryClient } );
		setActivePinia( pinia );
		queryClient.clear();
		localStorage.clear();
		vi.restoreAllMocks();

		alertCreateSpy = vi
			.spyOn( alertController, 'create' )
			.mockResolvedValue( {
				present: vi.fn().mockResolvedValue( undefined ),
			} as unknown as HTMLIonAlertElement );
		vi.spyOn( router, 'push' ).mockResolvedValue( undefined as never );
	} );

	afterEach( () => {
		vi.restoreAllMocks();
	} );

	test( 'migrates legacy dame_jwt_token once to SDK storage and removes legacy key', async () => {
		localStorage.setItem( 'dame_jwt_token', 'legacy-jwt-token-123456' );

		await app.runWithContext( async () => {
			const authStore = useAuthStore();
			expect( authStore.jwtSdk.getJwt() ).toBe(
				'legacy-jwt-token-123456'
			);
			expect( localStorage.getItem( 'dame_jwt_token' ) ).toBeNull();
			expect( localStorage.getItem( 'dame:jwt' ) ).toBe(
				'legacy-jwt-token-123456'
			);
		} );
	} );

	test( 'handles 2FA challenge without storing interim JWT and completes on verifyTwoFactor', async () => {
		await app.runWithContext( async () => {
			const authStore = useAuthStore();

			const fetchMock = vi
				.fn()
				// 1. POST /auth -> 2FA required
				.mockResolvedValueOnce(
					new Response(
						JSON.stringify( {
							success: true,
							data: {
								jwt: 'interim-2fa-jwt',
								two_factor_required: true,
								provider: 'Two_Factor_Totp',
							},
						} ),
						{ status: 200 }
					)
				)
				// 2. POST /auth/2fa -> final tokens
				.mockResolvedValueOnce(
					new Response(
						JSON.stringify( {
							success: true,
							data: {
								jwt: 'final-authenticated-jwt',
								refresh_token: 'final-refresh-token',
							},
						} ),
						{ status: 200 }
					)
				)
				// 3. GET /wp/v2/users/me
				.mockResolvedValueOnce(
					new Response(
						JSON.stringify( {
							name: 'Admin Club',
							email: 'admin@exemple.fr',
							roles: [ 'administrator' ],
						} ),
						{ status: 200 }
					)
				)
				// 4. GET /dame/v1/my-identities
				.mockResolvedValueOnce(
					new Response( JSON.stringify( [] ), { status: 200 } )
				);

			vi.stubGlobal( 'fetch', fetchMock );

			await authStore.login( 'admin', 'StrongPass!' );

			expect( authStore.isAuthenticated ).toBe( false );
			expect( authStore.jwtSdk.getJwt() ).toBeNull();
			expect( localStorage.getItem( 'dame_jwt_token' ) ).toBeNull();
			expect( authStore.twoFactorChallenge ).toEqual( {
				jwt: 'interim-2fa-jwt',
				provider: 'Two_Factor_Totp',
				username: 'admin',
			} );

			const verified = await authStore.verifyTwoFactor( '123456' );

			expect( verified ).toBe( true );
			expect( authStore.twoFactorChallenge ).toBeNull();
			expect( authStore.isAuthenticated ).toBe( true );
			expect( authStore.jwtSdk.getJwt() ).toBe(
				'final-authenticated-jwt'
			);
			expect( authStore.jwtSdk.getRefreshToken() ).toBe(
				'final-refresh-token'
			);
			expect( authStore.isAdmin ).toBe( true );
		} );
	} );

	test( 'keeps 2FA challenge on 401 TWO_FACTOR_INVALID_CODE and 429 TWO_FACTOR_RATE_LIMITED', async () => {
		const consoleErrorSpy = vi
			.spyOn( console, 'error' )
			.mockImplementation( () => {} );

		await app.runWithContext( async () => {
			const authStore = useAuthStore();
			authStore.twoFactorChallenge = {
				jwt: 'interim-2fa-jwt',
				provider: 'Two_Factor_Totp',
				username: 'admin',
			};

			const fetchMock = vi
				.fn()
				.mockResolvedValueOnce(
					new Response(
						JSON.stringify( {
							success: false,
							error_code: ERROR_CODES.TWO_FACTOR_INVALID_CODE,
							data: { message: 'Invalid 2FA code.' },
						} ),
						{ status: 401 }
					)
				)
				.mockResolvedValueOnce(
					new Response(
						JSON.stringify( {
							success: false,
							error_code: ERROR_CODES.TWO_FACTOR_RATE_LIMITED,
							data: { message: 'Too many attempts.' },
						} ),
						{ status: 429 }
					)
				);

			vi.stubGlobal( 'fetch', fetchMock );

			const firstAttempt = await authStore.verifyTwoFactor( '000000' );
			expect( firstAttempt ).toBe( false );
			expect( authStore.twoFactorChallenge ).not.toBeNull();
			expect( alertCreateSpy ).toHaveBeenLastCalledWith(
				expect.objectContaining( {
					message:
						'Code de vérification invalide. Veuillez réessayer.',
				} )
			);

			const secondAttempt = await authStore.verifyTwoFactor( '111111' );
			expect( secondAttempt ).toBe( false );
			expect( authStore.twoFactorChallenge ).not.toBeNull();
			expect( alertCreateSpy ).toHaveBeenLastCalledWith(
				expect.objectContaining( {
					message:
						'Trop de tentatives. Veuillez patienter avant de réessayer.',
				} )
			);
		} );
		consoleErrorSpy.mockRestore();
	} );

	test( 'resets 2FA challenge to login form on 401 TWO_FACTOR_INVALID_NONCE', async () => {
		const consoleErrorSpy = vi
			.spyOn( console, 'error' )
			.mockImplementation( () => {} );

		await app.runWithContext( async () => {
			const authStore = useAuthStore();
			authStore.twoFactorChallenge = {
				jwt: 'interim-2fa-jwt',
				provider: 'Two_Factor_Totp',
				username: 'admin',
			};

			vi.stubGlobal(
				'fetch',
				vi.fn().mockResolvedValueOnce(
					new Response(
						JSON.stringify( {
							success: false,
							error_code: ERROR_CODES.TWO_FACTOR_INVALID_NONCE,
							data: { message: 'Invalid or expired nonce.' },
						} ),
						{ status: 401 }
					)
				)
			);

			const result = await authStore.verifyTwoFactor( '123456' );
			expect( result ).toBe( false );
			expect( authStore.twoFactorChallenge ).toBeNull();
			expect( alertCreateSpy ).toHaveBeenCalledWith(
				expect.objectContaining( {
					message:
						'La session de vérification 2FA a expiré. Veuillez vous reconnecter.',
				} )
			);
		} );
		consoleErrorSpy.mockRestore();
	} );

	test( 'validateSession ignores VALIDATION_DISABLED (82) and refreshes on JWT_REVOKED (55) or JWT_AUDIENCE_MISMATCH (130)', async () => {
		await app.runWithContext( async () => {
			const authStore = useAuthStore();
			authStore.jwtSdk.setTokens( 'valid-jwt', 'valid-refresh' );
			const getValidJwtSpy = vi
				.spyOn( authStore.jwtSdk, 'getValidJwt' )
				.mockImplementation( async ( force?: boolean ) =>
					force ? 'refreshed-jwt' : 'valid-jwt'
				);

			const validateResponses = [
				new Response(
					JSON.stringify( {
						success: false,
						error_code: ERROR_CODES.VALIDATION_DISABLED,
						data: { message: 'Validation is not enabled.' },
					} ),
					{ status: 400 }
				),
				new Response(
					JSON.stringify( {
						success: false,
						error_code: ERROR_CODES.JWT_REVOKED,
						data: { message: 'Token has been revoked.' },
					} ),
					{ status: 401 }
				),
				new Response(
					JSON.stringify( {
						success: false,
						error_code: ERROR_CODES.JWT_AUDIENCE_MISMATCH,
						data: { message: 'Invalid JWT audience.' },
					} ),
					{ status: 401 }
				),
			];

			vi.stubGlobal(
				'fetch',
				vi.fn().mockImplementation( async ( input: RequestInfo | URL ) => {
					const url = String( input );
					if ( url.includes( '/auth/validate' ) ) {
						return (
							validateResponses.shift() ??
							new Response( JSON.stringify( { success: true } ), {
								status: 200,
							} )
						);
					}
					return new Response( JSON.stringify( [] ), {
						status: 200,
					} );
				} )
			);

			await authStore.validateSession();
			expect(
				getValidJwtSpy.mock.calls.filter( ( [ arg ] ) => arg === true )
			).toHaveLength( 0 );

			await authStore.validateSession();
			expect(
				getValidJwtSpy.mock.calls.filter( ( [ arg ] ) => arg === true )
			).toHaveLength( 1 );

			await authStore.validateSession();
			expect(
				getValidJwtSpy.mock.calls.filter( ( [ arg ] ) => arg === true )
			).toHaveLength( 2 );
		} );
	} );

	test( 'logout sets isAuthenticated to false immediately, clears storage even if SDK logout fails, and navigates after cleanup', async () => {
		await app.runWithContext( async () => {
			localStorage.setItem( 'dame:jwt', 'active-jwt-token-123456' );
			localStorage.setItem( 'dame:refresh_token', 'active-refresh-token' );
			localStorage.setItem(
				'dame_user',
				JSON.stringify( { name: 'Test User', email: 'test@exemple.fr', roles: [ 'subscriber' ] } )
			);
			localStorage.setItem(
				'dame_selected_identity',
				JSON.stringify( { id: 'member-1', type: 'member', member_id: 1, name: 'Test User' } )
			);

			const authStore = useAuthStore();
			expect( authStore.isAuthenticated ).toBe( true );

			const pushSpy = vi
				.spyOn( router, 'push' )
				.mockResolvedValue( undefined as never );
			const consoleWarnSpy = vi
				.spyOn( console, 'warn' )
				.mockImplementation( () => {} );

			let rejectSdkLogout!: ( _reason?: unknown ) => void;
			vi.spyOn( authStore.jwtSdk, 'logout' ).mockImplementation(
				() =>
					new Promise( ( _, reject ) => {
						rejectSdkLogout = reject;
					} )
			);

			const logoutPromise = authStore.logout();

			// Immédiatement avant même la résolution du SDK : isAuthenticated doit être false et la navigation ne doit pas encore avoir eu lieu.
			expect( authStore.isAuthenticated ).toBe( false );
			expect( pushSpy ).not.toHaveBeenCalled();

			rejectSdkLogout( new Error( 'Network error' ) );
			await logoutPromise;

			expect( authStore.isAuthenticated ).toBe( false );
			expect( authStore.user ).toBeNull();
			expect( authStore.selectedIdentity ).toBeNull();
			expect( localStorage.getItem( 'dame:jwt' ) ).toBeNull();
			expect( localStorage.getItem( 'dame:refresh_token' ) ).toBeNull();
			expect( localStorage.getItem( 'dame_user' ) ).toBeNull();
			expect( localStorage.getItem( 'dame_selected_identity' ) ).toBeNull();
			expect( pushSpy ).toHaveBeenCalledWith( '/tabs/home' );
			expect( consoleWarnSpy ).toHaveBeenCalled();
		} );
	} );

	test( 'fetchMyIdentities reconciles stale wp_virtual selectedIdentity to active member identity', async () => {
		await app.runWithContext( async () => {
			localStorage.setItem( 'dame:jwt', 'active-jwt-token-123456' );
			localStorage.setItem(
				'dame_user',
				JSON.stringify( {
					name: 'Admin Adhérent',
					email: 'admin@exemple.fr',
					roles: [ 'administrator', 'membre' ],
				} )
			);
			localStorage.setItem(
				'dame_selected_identity',
				JSON.stringify( {
					id: 'wp_virtual',
					name: 'Admin Adhérent',
					type: 'admin',
					member_id: 0,
				} )
			);

			const identitiesPayload = [
				{
					id: 'member_77',
					name: 'Admin Adhérent',
					firstname: 'Admin',
					type: 'member',
					member_id: 77,
					is_active_season: true,
				},
			];

			vi.stubGlobal(
				'fetch',
				vi.fn().mockResolvedValue(
					new Response( JSON.stringify( identitiesPayload ), {
						status: 200,
					} )
				)
			);

			const authStore = useAuthStore();
			authStore.jwtSdk.setTokens(
				'active-jwt-token-123456',
				'active-refresh-token'
			);
			vi.spyOn( authStore.jwtSdk, 'getValidJwt' ).mockResolvedValue(
				'active-jwt-token-123456'
			);
			vi.spyOn( authStore.jwtSdk, 'fetchWithAuth' ).mockResolvedValue(
				new Response( JSON.stringify( identitiesPayload ), {
					status: 200,
				} )
			);
			await authStore.fetchMyIdentities();

			expect( authStore.selectedIdentity?.id ).toBe( 'member_77' );
			expect( authStore.isSelectedIdentityActiveMember ).toBe( true );
			expect( authStore.isFreeAccessAdmin ).toBe( false );
			expect(
				JSON.parse(
					localStorage.getItem( 'dame_selected_identity' ) || '{}'
				).id
			).toBe( 'member_77' );
		} );
	} );
} );
