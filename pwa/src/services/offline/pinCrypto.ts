const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;

function toHex( bytes: Uint8Array ): string {
	return Array.from( bytes )
		.map( ( b ) => b.toString( 16 ).padStart( 2, '0' ) )
		.join( '' );
}

function fromHex( hex: string ): Uint8Array {
	const clean = hex.trim();
	const bytes = new Uint8Array( clean.length / 2 );
	for ( let i = 0; i < clean.length; i += 2 ) {
		bytes[ i / 2 ] = parseInt( clean.slice( i, i + 2 ), 16 );
	}
	return bytes;
}

function deriveArithmeticFallbackHex(
	pin: string,
	salt: Uint8Array
): string {
	const input = new TextEncoder().encode( pin );
	const state = new Uint32Array( 8 );
	for ( let i = 0; i < 8; i++ ) {
		state[ i ] =
			( salt[ i % salt.length ] ?? 0 ) * 16777619 +
			( salt[ ( i + 8 ) % salt.length ] ?? 0 ) * 2654435761 +
			( i + 1 ) * 2246822519;
	}
	for ( let round = 0; round < 10000; round++ ) {
		for ( let j = 0; j < input.length; j++ ) {
			const idx = ( round + j ) % 8;
			const nextIdx = ( idx + 1 ) % 8;
			const mixed =
				Math.imul( state[ idx ] ?? 0, 1664525 ) +
				( state[ nextIdx ] ?? 0 ) +
				( input[ j ] ?? 0 ) +
				round;
			state[ idx ] = mixed % 4294967296;
		}
	}
	return Array.from( state )
		.map( ( v ) => v.toString( 16 ).padStart( 8, '0' ) )
		.join( '' );
}

async function derivePbkdf2Hex(
	pin: string,
	salt: Uint8Array
): Promise< string > {
	if ( typeof crypto === 'undefined' || ! crypto.subtle ) {
		console.warn(
			'Web Crypto API (crypto.subtle) indisponible (contexte HTTP non sécurisé) : utilisation du fallback local.'
		);
		return deriveArithmeticFallbackHex( pin, salt );
	}
	const encoder = new TextEncoder();
	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		encoder.encode( pin ),
		{ name: 'PBKDF2' },
		false,
		[ 'deriveBits' ]
	);
	const saltBuffer = new Uint8Array( salt ).buffer;
	const derivedBits = await crypto.subtle.deriveBits(
		{
			name: 'PBKDF2',
			salt: saltBuffer,
			iterations: PBKDF2_ITERATIONS,
			hash: 'SHA-256',
		},
		keyMaterial,
		256
	);
	return toHex( new Uint8Array( derivedBits ) );
}

export async function hashClubPin(
	pin: string
): Promise< { hash: string; salt: string } > {
	const saltBytes = crypto.getRandomValues( new Uint8Array( SALT_BYTES ) );
	const hash = await derivePbkdf2Hex( pin, saltBytes );
	return {
		hash,
		salt: toHex( saltBytes ),
	};
}

export async function verifyClubPin(
	pin: string,
	expectedHash: string,
	saltHex: string
): Promise< boolean > {
	if ( ! pin || ! expectedHash || ! saltHex ) {
		return false;
	}
	const saltBytes = fromHex( saltHex );
	const computedHash = await derivePbkdf2Hex( pin, saltBytes );
	if ( computedHash.length !== expectedHash.length ) {
		return false;
	}
	// Comparaison en temps constant sur toute la longueur
	let mismatchCount = 0;
	for ( let i = 0; i < computedHash.length; i++ ) {
		if ( computedHash.charCodeAt( i ) !== expectedHash.charCodeAt( i ) ) {
			mismatchCount++;
		}
	}
	return mismatchCount === 0;
}
