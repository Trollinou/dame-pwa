import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';

const packageJson = JSON.parse(
	fs.readFileSync(
		fileURLToPath( new URL( '../package.json', import.meta.url ) ),
		'utf-8'
	)
);

function silenceSourcemapWarningsPlugin() {
	return {
		name: 'vite-plugin-silence-sourcemap-warnings',
		enforce: 'post' as const,
		configResolved( config: {
			logger: {
				warnOnce: ( _msg: string, _opts?: unknown ) => void;
				warn: ( _msg: string, _opts?: unknown ) => void;
			};
		} ) {
			const originalWarnOnce = config.logger.warnOnce;
			config.logger.warnOnce = ( msg: string, opts?: unknown ) => {
				if (
					typeof msg === 'string' &&
					msg.includes( 'points to missing source files' )
				) {
					return;
				}
				originalWarnOnce( msg, opts );
			};
		},
	};
}

function versionJsonPlugin() {
	return {
		name: 'vite-plugin-eea-version-json',
		generateBundle() {
			this.emitFile( {
				type: 'asset',
				fileName: 'version.json',
				source: JSON.stringify(
					{
						version: packageJson.version,
						buildTime: Date.now(),
					},
					null,
					2
				),
			} );
		},
	};
}

function renameEeaHtmlToIndexPlugin() {
	return {
		name: 'vite-plugin-eea-rename-html',
		enforce: 'post' as const,
		generateBundle(
			_options: unknown,
			bundle: Record< string, { fileName: string } >
		) {
			if ( bundle[ 'eea.html' ] ) {
				bundle[ 'eea.html' ].fileName = 'index.html';
			}
		},
	};
}

function eeaTreeShakeStubsPlugin() {
	const authStubPath = fileURLToPath(
		new URL( './src/stores/authEeaStub.ts', import.meta.url )
	);
	return {
		name: 'vite-plugin-eea-treeshake-stubs',
		enforce: 'pre' as const,
		resolveId( source: string, importer?: string ) {
			const normalizedSource = source.replace( /\\/g, '/' );
			if (
				normalizedSource === '@/stores/auth' ||
				normalizedSource.endsWith( '/src/stores/auth' ) ||
				normalizedSource.endsWith( '/src/stores/auth.ts' ) ||
				( normalizedSource === './auth' &&
					importer &&
					importer.replace( /\\/g, '/' ).includes( '/src/stores/' ) )
			) {
				return authStubPath;
			}
			return null;
		},
	};
}

export default defineConfig( {
	define: {
		__APP_VERSION__: JSON.stringify( packageJson.version ),
	},
	base: '/__EEA_ASSETS_BASE__/',
	cacheDir: '../node_modules/.vite',
	...( process.env.NODE_ENV === 'production'
		? {
				esbuild: {
					drop: [ 'console', 'debugger' ] as [ 'console', 'debugger' ],
				},
		  }
		: {} ),
	plugins: [
		eeaTreeShakeStubsPlugin(),
		silenceSourcemapWarningsPlugin(),
		vue( {
			template: {
				compilerOptions: {
					isCustomElement: ( tag ) =>
						tag.startsWith( 'cg-' ) || tag === 'piece',
				},
			},
		} ),
		versionJsonPlugin(),
		renameEeaHtmlToIndexPlugin(),
		VitePWA( {
			registerType: 'prompt',
			injectRegister: false,
			manifest: false,
			workbox: {
				skipWaiting: false,
				clientsClaim: false,
				navigateFallback: null,
				globPatterns: [
					'**/*.{js,css,html,ico,png,svg,wasm}',
					'stockfish/stockfish.js',
					'stockfish/stockfish.wasm',
				],
				globIgnores: [
					'**/version.json',
					'**/stats.html',
					'**/assets/icon/eea-source.jpeg',
					'**/assets/{alpha,cardinal,dubrovny,fantasy,firi,maestro,merida,staunty,tatiana}-*.css',
				],
				maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
				runtimeCaching: [
					{
						urlPattern:
							/.*\/wp-content\/uploads\/.*\.(?:png|jpg|jpeg|svg|webp|gif)(?:\?.*)?$/i,
						handler: 'CacheFirst',
						options: {
							cacheName: 'roi-lesson-media-v1',
							expiration: {
								maxEntries: 500,
								maxAgeSeconds: 180 * 24 * 60 * 60,
							},
							cacheableResponse: {
								statuses: [ 0, 200 ],
							},
						},
					},
					{
						urlPattern:
							/.*\/assets\/(?:alpha|cardinal|cburnett|dubrovny|fantasy|firi|maestro|merida|staunty|tatiana)-.*\.css$/,
						handler: 'CacheFirst',
						options: {
							cacheName: 'eea-chess-pieces-cache',
							expiration: {
								maxEntries: 15,
								maxAgeSeconds: 30 * 24 * 60 * 60,
							},
							cacheableResponse: {
								statuses: [ 0, 200 ],
							},
						},
					},
				],
			},
		} ),
	],
	resolve: {
		alias: {
			'@': fileURLToPath( new URL( './src', import.meta.url ) ),
		},
	},
	experimental: {
		renderBuiltUrl(
			filename: string,
			{ hostType }: { hostType: 'js' | 'css' | 'html' }
		) {
			if ( hostType === 'js' ) {
				return {
					runtime: `(window.__EEA_ASSETS_BASE__||"/__EEA_ASSETS_BASE__/")+${ JSON.stringify(
						filename
					) }`,
				};
			}
			if ( hostType === 'css' ) {
				// Dans les feuilles CSS (ex: polices/images relatives), garder le chemin relatif au dossier dist-eea/assets/.
				return { relative: true };
			}
			return `/__EEA_ASSETS_BASE__/${ filename }`;
		},
	},
	build: {
		outDir: 'dist-eea',
		emptyOutDir: true,
		target: 'es2021',
		chunkSizeWarningLimit: 1500,
		modulePreload: false,
		rollupOptions: {
			input: fileURLToPath( new URL( './eea.html', import.meta.url ) ),
			output: {
				manualChunks( id ) {
					if (
						id.includes( '/eg-chessboard/' ) ||
						id.includes( 'node_modules/chessops/' )
					) {
						return 'chess-vendor';
					}
					if ( id.includes( 'node_modules' ) ) {
						if (
							id.includes( 'node_modules/vue/' ) ||
							id.includes( 'node_modules/@vue/' ) ||
							id.includes( 'node_modules/pinia/' ) ||
							id.includes( 'node_modules/vue-router/' )
						) {
							return 'vue-vendor';
						}
						if (
							id.includes( 'node_modules/@ionic/' ) ||
							id.includes( 'node_modules/ionicons/' )
						) {
							return 'ionic-vendor';
						}
						if ( id.includes( 'node_modules/dexie/' ) ) {
							return 'dexie-vendor';
						}
					}
				},
			},
		},
	},
} );
