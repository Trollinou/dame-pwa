import { createApp } from 'vue';
import EeaApp from './EeaApp.vue';
import router from './router/eea';

import { IonicVue } from '@ionic/vue';
import { createPinia } from 'pinia';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { queryClient } from './queryClient';
import { vSafeHtml } from './directives/safeHtml';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/palettes/dark.system.css';

/* Theme variables & Shared Components */
import './theme/variables.css';
import './theme/shared-components.scss';

import {
	LEARNING_DATA_PROVIDER,
	setActiveLearningDataProvider,
} from '@/services/learning/LearningDataProvider';
import { OfflineIndexedDbProvider } from '@/services/learning/OfflineIndexedDbProvider';
import { useEeaSessionStore } from '@/stores/eeaSession';
import { useApprentissageStore } from '@/stores/apprentissage';
import { SyncEngine } from '@/services/offline/SyncEngine';

const pinia = createPinia();

const offlineProvider = new OfflineIndexedDbProvider();
setActiveLearningDataProvider( offlineProvider );

const app = createApp( EeaApp )
	.use( IonicVue, {
		mode: 'ios',
	} )
	.use( pinia )
	.use( router )
	.use( VueQueryPlugin, { queryClient } );

app.provide( LEARNING_DATA_PROVIDER, offlineProvider );
app.directive( 'safe-html', vSafeHtml );

async function bootstrapEea(): Promise< void > {
	const sessionStore = useEeaSessionStore();
	await sessionStore.loadFromDb();

	// Reprise automatique post-mise à jour SW si déclenchée par SyncEngine
	const syncEngine = new SyncEngine();
	try {
		const resumed = await syncEngine.resumePullIfNeeded();
		if ( resumed ) {
			await sessionStore.loadFromDb();
		}
	} catch ( err ) {
		console.warn( 'Reprise synchro post-MàJ échouée :', err );
	}

	// Charger le catalogue local si un profil est déjà actif
	if ( sessionStore.activeProfile ) {
		const apprentissageStore = useApprentissageStore();
		await apprentissageStore.fetchParcours( true );
		await apprentissageStore.fetchProgression( true );
	}

	// Surveillance d'inactivité en Mode Club
	sessionStore.startInactivityMonitor( () => {
		const apprentissageStore = useApprentissageStore();
		apprentissageStore.clearData();
		void router.replace( '/profiles' );
	} );

	await router.isReady();
	app.mount( '#app' );

	// Enregistrement du Service Worker en mode 'prompt' (zéro requête automatique)
	if ( typeof navigator !== 'undefined' && 'serviceWorker' in navigator ) {
		navigator.serviceWorker
			.register( './sw.js', {
				scope: './',
				updateViaCache: 'none',
			} )
			.catch( ( err ) => {
				console.warn(
					"Échec de l'enregistrement du Service Worker EEA:",
					err
				);
			} );
	}
}

void bootstrapEea();
