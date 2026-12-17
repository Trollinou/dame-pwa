import { EEA_MEDIA_CACHE_NAME } from './db';

export async function cacheLessonMediaUrls(
	urls: string[],
	onProgress?: ( _done: number, _total: number ) => void
): Promise< void > {
	if ( typeof caches === 'undefined' || urls.length === 0 ) {
		onProgress?.( urls.length, urls.length );
		return;
	}

	const uniqueUrls = Array.from( new Set( urls.filter( Boolean ) ) );
	const cache = await caches.open( EEA_MEDIA_CACHE_NAME );
	let done = 0;

	for ( const url of uniqueUrls ) {
		try {
			const existing = await cache.match( url );
			if ( ! existing ) {
				const response = await fetch( url, { mode: 'cors' } );
				if ( response.ok ) {
					await cache.put( url, response );
				}
			}
		} catch {
			// On tolère l'échec d'une image isolée sans bloquer la synchro globale
		} finally {
			done++;
			onProgress?.( done, uniqueUrls.length );
		}
	}
}

export async function garbageCollectMedia(
	activeUrls: Set< string >
): Promise< number > {
	if ( typeof caches === 'undefined' ) {
		return 0;
	}
	const cache = await caches.open( EEA_MEDIA_CACHE_NAME );
	const requests = await cache.keys();
	let removed = 0;

	for ( const req of requests ) {
		if ( ! activeUrls.has( req.url ) ) {
			const deleted = await cache.delete( req.url );
			if ( deleted ) {
				removed++;
			}
		}
	}
	return removed;
}
