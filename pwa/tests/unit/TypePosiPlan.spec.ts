import { describe, expect, test, vi, beforeEach } from 'vitest';
import { computed, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { queryClient } from '@/queryClient';
import TypePosiPlan from '@/views/learning/types/TypePosiPlan.vue';
import { EXERCISE_NAVIGATION_KEY } from '@/composables/learning/useExerciseNavigation';
import { EXERCISE_HEADER_KEY, type ExerciseHeaderState } from '@/composables/learning/useExerciseHeader';

const fireCelebrationMock = vi.fn();
vi.mock( '@/composables/learning/useCelebration', () => ( {
	fireExerciseCelebration: () => fireCelebrationMock(),
} ) );

// Mock eg-chessboard
vi.mock( 'eg-chessboard/vue', () => ( {
	default: {
		name: 'EgChessboard',
		props: [
			'diagram',
			'boardConfig',
			'playerColor',
			'mode',
			'stockfishConfig',
			'pieceSet',
			'boardTheme',
		],
		emits: [ 'move', 'board-created', 'square-click' ],
		template: `
      <div class="mock-eg-chessboard">
        <span class="mock-fen">{{ diagram ? diagram.fen : '' }}</span>
      </div>
    `,
	},
} ) );

describe( 'TypePosiPlan.vue', () => {
	beforeEach( () => {
		setActivePinia( createPinia() );
		fireCelebrationMock.mockClear();
	} );

	const samplePgn = `[Event "EA_Activité_CavalierAuCentre: EA_Niv1_A_PA_Posi’plan"]
[FEN "r5k1/2qr1ppp/3p1b2/1p2p3/pPp1P3/P4P2/2P2QPP/2NRR1K1 w - - 0 12"]
[SetUp "1"]

{ [%cal Gc2c3,Rd1d5,Yc1e2] }
12. Ne2 { Le Bon coup ! } (12. Rd5 { Variante Tour } 12... Bd8 13. Red1 Qc6) (12. c3 { Variante Pion } 12... d5) 12... Rad8 13. Nc3 (13. Ng3 { Mauvaise case }) 13... Qc6 14. Nd5 { Bravo pour le plan ! } *`;

	const sampleConfig = {
		consigne: 'Évaluez la position et choisissez le meilleur plan.',
		pgn: samplePgn,
		metaTitre: 'PosiPlan Test',
		metaTypeLabel: "Posi'Plan",
		metaChapitreNiveauLabel: 'Niveau 1',
	};

	test( 'affiche ContentHeader et SeriesCardFooter avec le choix initial à 3 branches', () => {
		const headerState = ref<ExerciseHeaderState>( {} );
		const wrapper = mount( TypePosiPlan, {
			props: {
				config: sampleConfig,
				id: 55,
			},
			global: {
				plugins: [ createPinia(), [ VueQueryPlugin, { queryClient } ] ],
				provide: {
					[ EXERCISE_HEADER_KEY as symbol ]: {
						state: headerState,
						isManagedByShell: ref( true ),
						setHeaderState: ( next: ExerciseHeaderState ) => {
							headerState.value = { ...next };
						},
						resetHeaderState: () => {},
					},
				},
			},
		} );

		// Vérifie l'en-tête piloté via useExerciseHeader
		expect( headerState.value.consigne ).toBe(
			'Évaluez la position et choisissez le meilleur plan.'
		);
		expect( headerState.value.stepBadgeText ).toBe( 'Étape 1 / 4' );
		expect( wrapper.text() ).toContain( 'Étape 1 / 4' );

		// Vérifie l'absence des boutons de choix (coup à jouer directement sur l'échiquier)
		expect( wrapper.findAll( '.choice-btn' ) ).toHaveLength( 0 );
		expect( wrapper.findComponent( { name: 'EgChessboard' } ).exists() ).toBe( true );

		// Vérifie SeriesCardFooter
		const footer = wrapper.findComponent( { name: 'SeriesCardFooter' } );
		expect( footer.exists() ).toBe( true );
		expect( footer.props( 'isSolved' ) ).toBe( false );
	} );

	test( 'permet d’explorer une variante puis de revenir au choix initial', async () => {
		const wrapper = mount( TypePosiPlan, {
			props: {
				config: sampleConfig,
				id: 55,
			},
			global: {
				plugins: [ createPinia(), [ VueQueryPlugin, { queryClient } ] ],
			},
		} );

		// Coup correspondant à la variante Rd5 sur l'échiquier
		const initialBoard = wrapper.findComponent( { name: 'EgChessboard' } );
		await initialBoard.vm.$emit( 'move', { from: 'd1', to: 'd5', san: 'Rd5' } );
		await wrapper.vm.$nextTick();

		// On est maintenant en mode variante
		expect( wrapper.text() ).toContain( 'Variante alternative' );
		const prevBtn = wrapper.find( 'ion-button[title="Précédent"]' );
		const nextBtn = wrapper.find( 'ion-button[title="Suivant"]' );
		expect( prevBtn.exists() ).toBe( true );
		expect( nextBtn.exists() ).toBe( true );

		// Clic sur le bouton de retour au choix initial
		const returnBtn = wrapper.find( '.return-btn' );
		expect( returnBtn.exists() ).toBe( true );
		await returnBtn.trigger( 'click' );
		await wrapper.vm.$nextTick();

		// On est revenu au choix initial (sans boutons de choix)
		expect( wrapper.findComponent( { name: 'EgChessboard' } ).exists() ).toBe( true );
		expect( wrapper.findAll( '.choice-btn' ) ).toHaveLength( 0 );
	} );

	test( 'sélectionner le bon plan valide le choix initial et permet d’avancer sur la branche principale', async () => {
		const wrapper = mount( TypePosiPlan, {
			props: {
				config: sampleConfig,
				id: 55,
			},
			global: {
				plugins: [ createPinia(), [ VueQueryPlugin, { queryClient } ] ],
				provide: {
					[ EXERCISE_NAVIGATION_KEY as symbol ]: {
						hasNext: computed( () => true ),
						nextLabel: computed( () => 'Exercice suivant' ),
						hasCourse: computed( () => true ),
						courseUrl: computed( () => '/cours/1' ),
						onNext: vi.fn(),
						onCourse: vi.fn(),
					},
				},
			},
		} );

		// Coup hors propositions sur l'échiquier
		const initialBoard = wrapper.findComponent( { name: 'EgChessboard' } );
		await initialBoard.vm.$emit( 'move', { from: 'a3', to: 'a4', san: 'a4' } );
		await wrapper.vm.$nextTick();
		const footer = wrapper.findComponent( { name: 'SeriesCardFooter' } );
		expect( footer.props( 'feedback' )?.type ).toBe( 'warning' );

		// Bon coup initial (Ne2) sur l'échiquier
		await initialBoard.vm.$emit( 'move', { from: 'c1', to: 'e2', san: 'Ne2' } );
		await wrapper.vm.$nextTick();

		// SeriesCardFooter doit être résolu
		expect( footer.props( 'isSolved' ) ).toBe( true );
		expect( footer.props( 'feedback' )?.type ).toBe( 'success' );

		// Avancer vers l'étape suivante (PGN de réponse adverse 12... Rad8)
		const nextCardBtn = wrapper.find( '.next-card-btn' );
		await nextCardBtn.trigger( 'click' );
		await wrapper.vm.$nextTick();

		expect( wrapper.text() ).toContain( 'Étape 2 / 4' );
	} );

	test( 'parcours complet de l’exercice avec validation successive et émission de success à la fin', async () => {
		const wrapper = mount( TypePosiPlan, {
			props: {
				config: sampleConfig,
				id: 55,
			},
			global: {
				plugins: [ createPinia(), [ VueQueryPlugin, { queryClient } ] ],
				provide: {
					[ EXERCISE_NAVIGATION_KEY as symbol ]: {
						hasNext: computed( () => true ),
						nextLabel: computed( () => 'Exercice suivant' ),
						hasCourse: computed( () => true ),
						courseUrl: computed( () => '/cours/1' ),
						onNext: vi.fn(),
						onCourse: vi.fn(),
					},
				},
			},
		} );

		// 1. Choix initial (Ne2) joué sur l'échiquier
		const initialBoard = wrapper.findComponent( { name: 'EgChessboard' } );
		await initialBoard.vm.$emit( 'move', { from: 'c1', to: 'e2', san: 'Ne2' } );
		await wrapper.vm.$nextTick();

		await wrapper.find( '.next-card-btn' ).trigger( 'click' );
		await wrapper.vm.$nextTick();

		// 2. Étape 2 : PGN (12... Rad8)
		expect( wrapper.text() ).toContain( 'Étape 2 / 4' );
		const nextPgnBtn = wrapper.find( 'ion-button[title="Suivant"]' );
		await nextPgnBtn.trigger( 'click' );
		await wrapper.vm.$nextTick();

		await wrapper.find( '.next-card-btn' ).trigger( 'click' );
		await wrapper.vm.$nextTick();

		// 3. Étape 3 : QCM coup 13 (Nc3 / Cc3) joué directement sur l'échiquier
		expect( wrapper.text() ).toContain( 'Étape 3 / 4' );
		expect( wrapper.findAll( '.choice-btn' ) ).toHaveLength( 0 );

		const qcmBoard = wrapper.findComponent( { name: 'EgChessboard' } );
		const footer = wrapper.findComponent( { name: 'SeriesCardFooter' } );

		// Coup non proposé dans les choix
		await qcmBoard.vm.$emit( 'move', { from: 'a3', to: 'a4', san: 'a4' } );
		await wrapper.vm.$nextTick();
		expect( footer.props( 'feedback' )?.type ).toBe( 'warning' );

		// Mauvais coup proposé dans le PGN (Ng3)
		await qcmBoard.vm.$emit( 'move', { from: 'e2', to: 'g3', san: 'Ng3' } );
		await wrapper.vm.$nextTick();
		expect( footer.props( 'feedback' )?.type ).toBe( 'danger' );

		// Bon coup (Nc3)
		await qcmBoard.vm.$emit( 'move', { from: 'b1', to: 'c3', san: 'Nc3' } );
		await wrapper.vm.$nextTick();
		expect( footer.props( 'feedback' )?.type ).toBe( 'success' );
		expect( footer.props( 'isSolved' ) ).toBe( true );

		await wrapper.find( '.next-card-btn' ).trigger( 'click' );
		await wrapper.vm.$nextTick();

		// 4. Étape 4 : PGN (13... Qc6 et 14. Nd5)
		expect( wrapper.text() ).toContain( 'Étape 4 / 4' );
		const nextBtnFinal1 = wrapper.find( 'ion-button[title="Suivant"]' );
		await nextBtnFinal1.trigger( 'click' ); // Coup 1 : 13... Qc6
		await wrapper.vm.$nextTick();

		const nextBtnFinal2 = wrapper.find( 'ion-button[title="Suivant"]' );
		await nextBtnFinal2.trigger( 'click' ); // Coup 2 : 14. Nd5 (fin du PGN)
		await wrapper.vm.$nextTick();

		// Validation finale
		expect( wrapper.emitted( 'success' ) ).toBeTruthy();
	} );
} );
