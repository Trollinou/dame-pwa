import type { PieceSet } from 'eg-chessboard';
import { AVAILABLE_PIECE_SET_OPTIONS } from '@/stores/chessPreferences';
import { removeAccents } from '@/utils/stringUtils';

export type AvatarPieceRole =
	| 'pawn'
	| 'knight'
	| 'bishop'
	| 'rook'
	| 'queen'
	| 'king';

export type AvatarPieceColor = 'white' | 'black';

export type AvatarBgColor =
	| 'blue'
	| 'emerald'
	| 'amber'
	| 'rose'
	| 'violet'
	| 'cyan'
	| 'orange'
	| 'indigo'
	| 'teal'
	| 'pink';

export interface MemberAvatarConfig {
	piece: AvatarPieceRole;
	piece_color: AvatarPieceColor;
	piece_set: PieceSet;
	bg_color: AvatarBgColor;
	updated_at?: string;
}

export const AVATAR_PIECE_OPTIONS: ReadonlyArray< {
	role: AvatarPieceRole;
	label: string;
} > = [
	{ role: 'pawn', label: 'Pion' },
	{ role: 'knight', label: 'Cavalier' },
	{ role: 'bishop', label: 'Fou' },
	{ role: 'rook', label: 'Tour' },
	{ role: 'queen', label: 'Dame' },
	{ role: 'king', label: 'Roi' },
];

export const AVATAR_BG_COLOR_OPTIONS: ReadonlyArray< {
	id: AvatarBgColor;
	label: string;
} > = [
	{ id: 'blue', label: 'Bleu' },
	{ id: 'emerald', label: 'Vert' },
	{ id: 'amber', label: 'Or' },
	{ id: 'rose', label: 'Framb.' },
	{ id: 'violet', label: 'Violet' },
	{ id: 'cyan', label: 'Turquoise' },
	{ id: 'orange', label: 'Orange' },
	{ id: 'indigo', label: 'Indigo' },
	{ id: 'teal', label: 'Sarcelle' },
	{ id: 'pink', label: 'Rose' },
];

const VALID_PIECE_ROLES = new Set< string >(
	AVATAR_PIECE_OPTIONS.map( ( opt ) => opt.role )
);
const VALID_BG_COLORS = new Set< string >(
	AVATAR_BG_COLOR_OPTIONS.map( ( opt ) => opt.id )
);
const VALID_PIECE_SETS = new Set< string >(
	AVAILABLE_PIECE_SET_OPTIONS.map( ( opt ) => opt.id )
);

/**
 * Generates a deterministic default avatar configuration for a member.
 *
 * @param memberId Member identifier
 */
export function getDefaultAvatar( memberId: number ): MemberAvatarConfig {
	const safeId = Math.abs( Math.trunc( memberId ) || 0 );
	const piece =
		AVATAR_PIECE_OPTIONS[ safeId % AVATAR_PIECE_OPTIONS.length ]?.role ??
		'pawn';
	const bg_color =
		AVATAR_BG_COLOR_OPTIONS[
			( safeId * 7 ) % AVATAR_BG_COLOR_OPTIONS.length
		]?.id ?? 'blue';

	return {
		piece,
		piece_color: 'white',
		piece_set: 'cburnett',
		bg_color,
	};
}

/**
 * Validates and resolves a stored avatar configuration, falling back to deterministic defaults
 * for any missing or unknown field.
 *
 * @param avatar   Stored avatar configuration
 * @param memberId Member identifier
 */
export function resolveProfileAvatar(
	avatar: MemberAvatarConfig | null | undefined,
	memberId: number
): MemberAvatarConfig {
	const fallback = getDefaultAvatar( memberId );
	if ( ! avatar || typeof avatar !== 'object' ) {
		return fallback;
	}

	const piece = VALID_PIECE_ROLES.has( avatar.piece )
		? avatar.piece
		: fallback.piece;
	const piece_color: AvatarPieceColor =
		avatar.piece_color === 'white' || avatar.piece_color === 'black'
			? avatar.piece_color
			: fallback.piece_color;
	const piece_set = VALID_PIECE_SETS.has( avatar.piece_set )
		? avatar.piece_set
		: fallback.piece_set;
	const bg_color = VALID_BG_COLORS.has( avatar.bg_color )
		? avatar.bg_color
		: fallback.bg_color;

	return {
		piece,
		piece_color,
		piece_set,
		bg_color,
		...( avatar.updated_at ? { updated_at: avatar.updated_at } : {} ),
	};
}

/**
 * Extracts uppercase dot-separated initials from a last name.
 * Example: "GUEDES DA SILVA SANTOS" -> "G.D.S.S.", "MAS-VEILLON" -> "M.V."
 *
 * @param nom Member last name
 */
export function formatLastNameInitials(
	nom: string | null | undefined
): string {
	if ( ! nom ) {
		return '';
	}
	const tokens = nom
		.trim()
		.split( /[\s-]+/ )
		.filter( ( token ) => token.length > 0 );
	if ( tokens.length === 0 ) {
		return '';
	}
	return tokens
		.map( ( token ) => `${ token.charAt( 0 ).toLocaleUpperCase( 'fr' ) }.` )
		.join( '' );
}

export interface ProfileDisplayLabel {
	firstName: string;
	secondaryLabel: string;
	isFullLastName: boolean;
}

/**
 * Computes child-friendly display labels across the entire roster:
 * shows first name + last-name initials, expanding to the full last name
 * only when two or more profiles share the same (firstName, initials) key.
 *
 * @param profiles Full roster list of profiles
 */
export function buildProfileDisplayLabels(
	profiles: ReadonlyArray< {
		memberId: number;
		prenom: string;
		nom: string;
		displayName: string;
	} >
): Map< number, ProfileDisplayLabel > {
	const entries = profiles.map( ( p ) => {
		const hasSeparateNames = Boolean( p.prenom?.trim() && p.nom?.trim() );
		const firstName = ( p.prenom || p.displayName || '' ).trim();
		const initials = hasSeparateNames
			? formatLastNameInitials( p.nom )
			: '';
		const collisionKey = hasSeparateNames
			? `${ removeAccents( firstName ).toLowerCase() }|${ removeAccents(
					initials
			  ).toLowerCase() }`
			: '';
		return {
			memberId: p.memberId,
			nom: ( p.nom || '' ).trim(),
			hasSeparateNames,
			firstName,
			initials,
			collisionKey,
		};
	} );

	const keyCounts = new Map< string, number >();
	for ( const entry of entries ) {
		if ( ! entry.collisionKey ) {
			continue;
		}
		keyCounts.set(
			entry.collisionKey,
			( keyCounts.get( entry.collisionKey ) ?? 0 ) + 1
		);
	}

	const result = new Map< number, ProfileDisplayLabel >();
	for ( const entry of entries ) {
		if ( ! entry.hasSeparateNames ) {
			result.set( entry.memberId, {
				firstName: entry.firstName,
				secondaryLabel: '',
				isFullLastName: false,
			} );
			continue;
		}

		const isHomonym = ( keyCounts.get( entry.collisionKey ) ?? 0 ) > 1;
		result.set( entry.memberId, {
			firstName: entry.firstName,
			secondaryLabel: isHomonym ? entry.nom : entry.initials,
			isFullLastName: isHomonym,
		} );
	}

	return result;
}
