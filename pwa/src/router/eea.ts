import { createRouter, createWebHashHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { useEeaSessionStore } from '@/stores/eeaSession';

const routes: Array< RouteRecordRaw > = [
	{
		path: '/activation',
		name: 'EeaActivation',
		component: () => import( '@/views/eea/EeaActivationPage.vue' ),
	},
	{
		path: '/play',
		name: 'EeaPlay',
		component: () => import( '@/views/learning/PlayPage.vue' ),
	},
	{
		path: '/analysis',
		name: 'EeaAnalysis',
		component: () => import( '@/views/learning/AnalysisPage.vue' ),
	},
	{
		path: '/',
		component: () => import( '@/views/eea/EeaTabsPage.vue' ),
		children: [
			{
				path: '',
				redirect: '/profiles',
			},
			{
				path: 'profiles',
				name: 'EeaProfiles',
				component: () => import( '@/views/eea/EeaProfilesPage.vue' ),
			},
			{
				path: 'sync',
				name: 'EeaSync',
				component: () => import( '@/views/eea/EeaSyncPage.vue' ),
			},
			{
				path: 'apprendre',
				name: 'EeaApprendreHub',
				component: () =>
					import( '@/views/learning/ApprentissageHubPage.vue' ),
			},
			{
				path: 'apprendre/cours',
				name: 'EeaApprendreCoursList',
				component: () =>
					import( '@/views/learning/ApprentissageCoursListPage.vue' ),
			},
			{
				path: 'apprendre/cours/:id',
				name: 'EeaApprendreCours',
				component: () => import( '@/views/learning/CoursPage.vue' ),
			},
			{
				path: 'apprendre/contenu/:id',
				name: 'EeaApprendreContenu',
				component: () => import( '@/views/learning/ContenuPage.vue' ),
			},
		],
	},
	{
		path: '/:pathMatch(.*)*',
		redirect: '/profiles',
	},
];

const router = createRouter( {
	history: createWebHashHistory(),
	routes,
} );

router.beforeEach( async ( to ) => {
	const session = useEeaSessionStore();
	if ( ! session.isInitialized ) {
		await session.loadFromDb();
	}

	const isPublicActivation = to.path === '/activation';

	if ( session.isLocked || ! session.isActivated || ! session.hasInitialSync ) {
		if ( ! isPublicActivation ) {
			return '/activation';
		}
		return true;
	}

	if ( isPublicActivation ) {
		return '/profiles';
	}

	// Si la route nécessite un profil actif mais qu'aucun n'est sélectionné
	const needsProfile =
		to.path.startsWith( '/apprendre' ) ||
		to.path === '/play' ||
		to.path === '/analysis';
	if ( needsProfile && ! session.activeProfile ) {
		if (
			session.mode === 'individual' &&
			session.profiles.length === 1 &&
			session.profiles[ 0 ]
		) {
			session.selectProfile( session.profiles[ 0 ].memberId );
			return true;
		}
		return '/profiles';
	}

	return true;
} );

export default router;
