import { webcrypto } from 'node:crypto';
import { describe, it, expect, beforeAll } from 'vitest';
import { hashClubPin, verifyClubPin } from '@/services/offline/pinCrypto';

beforeAll( () => {
	if ( ! globalThis.crypto?.subtle ) {
		Object.defineProperty( globalThis, 'crypto', {
			value: webcrypto,
			configurable: true,
		} );
	}
} );

describe( 'pinCrypto (PBKDF2-SHA256)', () => {
	it( 'génère un sel unique et valide le bon code PIN', async () => {
		const { hash, salt } = await hashClubPin( '1234' );
		expect( hash ).toHaveLength( 64 );
		expect( salt ).toHaveLength( 32 );

		const isValid = await verifyClubPin( '1234', hash, salt );
		expect( isValid ).toBe( true );
	} );

	it( 'rejette un mauvais code PIN ou un hash vide', async () => {
		const { hash, salt } = await hashClubPin( '567890' );
		expect( await verifyClubPin( '567891', hash, salt ) ).toBe( false );
		expect( await verifyClubPin( '', hash, salt ) ).toBe( false );
		expect( await verifyClubPin( '567890', '', salt ) ).toBe( false );
	} );
} );
