import { ref } from 'vue';
import type { Identity } from './auth/types';

/**
 * Stub léger utilisé uniquement lors du build EEA pour empêcher Rollup
 * d'embarquer le routeur principal (dame-pwa) et les vues admin/public.
 */
export function useAuthStore() {
	return {
		isAuthenticated: false,
		canAccessApprentissage: false,
		selectedIdentity: ref< Identity | null >( null ).value,
		token: '',
		jwtSdk: {
			isAuthenticated: () => false,
			fetchWithAuth: () => Promise.reject( new Error( 'Offline EEA' ) ),
		},
		tryRefreshToken: () => Promise.resolve( null ),
		clearData: () => {},
	};
}
