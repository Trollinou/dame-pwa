import { describe, it, expect } from 'vitest';
import {
	AVATAR_BG_COLOR_OPTIONS,
	AVATAR_PIECE_OPTIONS,
	buildProfileDisplayLabels,
	formatLastNameInitials,
	getDefaultAvatar,
	resolveProfileAvatar,
	type MemberAvatarConfig,
} from '@/utils/eeaProfileUtils';

describe( 'eeaProfileUtils', () => {
	describe( 'formatLastNameInitials', () => {
		it( 'formats simple and compound last names into dot-separated uppercase initials', () => {
			expect( formatLastNameInitials( 'MINAUD' ) ).toBe( 'M.' );
			expect( formatLastNameInitials( 'GUEDES DA SILVA SANTOS' ) ).toBe(
				'G.D.S.S.'
			);
			expect( formatLastNameInitials( 'MAS-VEILLON' ) ).toBe( 'M.V.' );
			expect( formatLastNameInitials( '  de la fontaine  ' ) ).toBe(
				'D.L.F.'
			);
		} );

		it( 'returns empty string for empty or nullish inputs', () => {
			expect( formatLastNameInitials( '' ) ).toBe( '' );
			expect( formatLastNameInitials( '   ' ) ).toBe( '' );
			expect( formatLastNameInitials( null ) ).toBe( '' );
			expect( formatLastNameInitials( undefined ) ).toBe( '' );
		} );
	} );

	describe( 'buildProfileDisplayLabels', () => {
		it( 'uses initials by default and expands to full last name only on (firstName, initials) homonymy', () => {
			const labels = buildProfileDisplayLabels( [
				{
					memberId: 1,
					prenom: 'Théo',
					nom: 'DUPONT',
					displayName: 'Théo DUPONT',
				},
				{
					memberId: 2,
					prenom: 'Theo',
					nom: 'DURAND',
					displayName: 'Theo DURAND',
				},
				{
					memberId: 3,
					prenom: 'Hugo',
					nom: 'GUEDES DA SILVA SANTOS',
					displayName: 'Hugo GUEDES DA SILVA SANTOS',
				},
				{
					memberId: 4,
					prenom: 'Hugo',
					nom: 'MOREL DA ROCHA',
					displayName: 'Hugo MOREL DA ROCHA',
				},
				{
					memberId: 5,
					prenom: '',
					nom: '',
					displayName: 'Admin Club',
				},
			] );

			// Théo D. and Theo D. collide across accents and case
			expect( labels.get( 1 ) ).toEqual( {
				firstName: 'Théo',
				secondaryLabel: 'DUPONT',
				isFullLastName: true,
			} );
			expect( labels.get( 2 ) ).toEqual( {
				firstName: 'Theo',
				secondaryLabel: 'DURAND',
				isFullLastName: true,
			} );

			// Hugo G.D.S.S. vs Hugo M.D.R. have distinct initials
			expect( labels.get( 3 ) ).toEqual( {
				firstName: 'Hugo',
				secondaryLabel: 'G.D.S.S.',
				isFullLastName: false,
			} );
			expect( labels.get( 4 ) ).toEqual( {
				firstName: 'Hugo',
				secondaryLabel: 'M.D.R.',
				isFullLastName: false,
			} );

			// Fallback when prenom/nom are absent
			expect( labels.get( 5 ) ).toEqual( {
				firstName: 'Admin Club',
				secondaryLabel: '',
				isFullLastName: false,
			} );
		} );
	} );

	describe( 'getDefaultAvatar & resolveProfileAvatar', () => {
		it( 'produces deterministic valid defaults per memberId', () => {
			const a = getDefaultAvatar( 42 );
			const b = getDefaultAvatar( 42 );
			expect( a ).toEqual( b );
			expect(
				AVATAR_PIECE_OPTIONS.some( ( p ) => p.role === a.piece )
			).toBe( true );
			expect(
				AVATAR_BG_COLOR_OPTIONS.some( ( c ) => c.id === a.bg_color )
			).toBe( true );
			expect( a.piece_color ).toBe( 'white' );
			expect( a.piece_set ).toBe( 'cburnett' );
		} );

		it( 'preserves valid custom config and falls back for invalid fields', () => {
			const custom: MemberAvatarConfig = {
				piece: 'knight',
				piece_color: 'black',
				piece_set: 'merida',
				bg_color: 'emerald',
				updated_at: '2026-12-06T10:00:00Z',
			};
			expect( resolveProfileAvatar( custom, 10 ) ).toEqual( custom );

			const invalid = {
				piece: 'dragon',
				piece_color: 'red',
				piece_set: 'unknown_set',
				bg_color: 'neon',
			} as unknown as MemberAvatarConfig;
			expect( resolveProfileAvatar( invalid, 10 ) ).toEqual(
				getDefaultAvatar( 10 )
			);
			expect( resolveProfileAvatar( null, 10 ) ).toEqual(
				getDefaultAvatar( 10 )
			);
		} );
	} );
} );
