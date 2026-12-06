import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { OfflineDeviceMode } from '@/types/roi';
import {
	offlineDb,
	type DeviceAuthMetaRecord,
	type DeviceSyncStateRecord,
	type OfflineProfileRecord,
	purgeAllOfflineData,
} from '@/services/offline/db';
import { hashClubPin, verifyClubPin } from '@/services/offline/pinCrypto';
import type { MemberAvatarConfig } from '@/utils/eeaProfileUtils';

const ACTIVE_PROFILE_STORAGE_KEY = 'roi_learn_active_profile_id';

export interface StorageDiagnostic {
	persisted: boolean;
	usageBytes: number;
	quotaBytes: number;
}

export const useEeaSessionStore = defineStore( 'eeaSession', () => {
	const isInitialized = ref( false );
	const authMeta = ref< DeviceAuthMetaRecord | null >( null );
	const syncState = ref< DeviceSyncStateRecord | null >( null );
	const profiles = ref< OfflineProfileRecord[] >( [] );
	const activeProfileId = ref< number | null >( null );
	const pendingOutboxCount = ref( 0 );
	const pendingGamesCount = ref( 0 );
	const pendingAvatarsCount = ref( 0 );
	const storageDiagnostic = ref< StorageDiagnostic >( {
		persisted: false,
		usageBytes: 0,
		quotaBytes: 0,
	} );

	let inactivityTimer: ReturnType< typeof setTimeout > | null = null;
	let inactivityListenersAttached = false;
	let onInactivityLockCallback: ( () => void ) | null = null;

	const isActivated = computed( () => Boolean( authMeta.value?.deviceToken ) );
	const mode = computed< OfflineDeviceMode | null >(
		() => authMeta.value?.mode ?? null
	);
	const isLocked = computed( () => Boolean( syncState.value?.isLocked ) );
	const lockReason = computed( () => syncState.value?.lockReason ?? null );
	const catalogVersion = computed(
		() => syncState.value?.catalogVersion || ''
	);
	const hasInitialSync = computed( () => Boolean( catalogVersion.value ) );
	const activeProfile = computed< OfflineProfileRecord | null >( () => {
		if ( activeProfileId.value === null ) {
			return null;
		}
		return (
			profiles.value.find(
				( p ) => p.memberId === activeProfileId.value
			) ?? null
		);
	} );
	const totalPendingCount = computed(
		() =>
			pendingOutboxCount.value +
			pendingGamesCount.value +
			pendingAvatarsCount.value
	);

	const refreshStorageDiagnostic = async (): Promise< void > => {
		if ( typeof navigator === 'undefined' || ! navigator.storage ) {
			return;
		}
		try {
			const persisted = await navigator.storage.persisted();
			const estimate = await navigator.storage.estimate();
			storageDiagnostic.value = {
				persisted,
				usageBytes: estimate.usage ?? 0,
				quotaBytes: estimate.quota ?? 0,
			};
		} catch {
			// Silencieux si StorageManager indisponible
		}
	};

	const requestPersistentStorage = async (): Promise< boolean > => {
		if (
			typeof navigator === 'undefined' ||
			! navigator.storage ||
			typeof navigator.storage.persist !== 'function'
		) {
			return false;
		}
		try {
			const granted = await navigator.storage.persist();
			await refreshStorageDiagnostic();
			return granted;
		} catch {
			return false;
		}
	};

	const refreshCounts = async (): Promise< void > => {
		pendingOutboxCount.value = await offlineDb.sync_outbox_progress
			.where( 'status' )
			.equals( 'pending' )
			.count();
		pendingGamesCount.value = await offlineDb.local_games
			.where( 'syncStatus' )
			.equals( 'pending' )
			.count();
		pendingAvatarsCount.value = (
			await offlineDb.profiles.toArray()
		).filter( ( p ) => p.avatarPendingSync ).length;
	};

	const loadFromDb = async (): Promise< void > => {
		const auth = await offlineDb.device_meta.get( 'auth' );
		const sync = await offlineDb.device_meta.get( 'sync_state' );
		authMeta.value =
			auth && auth.key === 'auth' ? auth : null;
		syncState.value =
			sync && sync.key === 'sync_state' ? sync : null;
		profiles.value = await offlineDb.profiles.orderBy( 'nom' ).toArray();

		if ( typeof sessionStorage !== 'undefined' ) {
			const storedId = sessionStorage.getItem(
				ACTIVE_PROFILE_STORAGE_KEY
			);
			const parsed = storedId ? parseInt( storedId, 10 ) : NaN;
			if (
				! isNaN( parsed ) &&
				profiles.value.some( ( p ) => p.memberId === parsed )
			) {
				activeProfileId.value = parsed;
			} else if (
				authMeta.value?.mode === 'individual' &&
				profiles.value.length === 1 &&
				profiles.value[ 0 ]
			) {
				activeProfileId.value = profiles.value[ 0 ].memberId;
			} else {
				activeProfileId.value = null;
			}
		}

		await refreshCounts();
		await refreshStorageDiagnostic();
		isInitialized.value = true;
	};

	const saveActivationMeta = async (
		meta: DeviceAuthMetaRecord
	): Promise< void > => {
		await offlineDb.device_meta.put( meta );
		const existingSync = await offlineDb.device_meta.get( 'sync_state' );
		if ( ! existingSync ) {
			await offlineDb.device_meta.put( {
				key: 'sync_state',
				catalogVersion: '',
				lastSyncAt: null,
				lastServerTime: null,
				isLocked: false,
				lockReason: null,
			} );
		}
		await loadFromDb();
		await requestPersistentStorage();
	};

	const updateClubPin = async ( newPin: string ): Promise< void > => {
		if ( ! authMeta.value ) {
			return;
		}
		const { hash, salt } = await hashClubPin( newPin );
		const updated: DeviceAuthMetaRecord = {
			...authMeta.value,
			clubPinHash: hash,
			clubPinSalt: salt,
		};
		await offlineDb.device_meta.put( updated );
		authMeta.value = updated;
	};

	const verifyPin = async ( pin: string ): Promise< boolean > => {
		if (
			! authMeta.value?.clubPinHash ||
			! authMeta.value?.clubPinSalt
		) {
			return false;
		}
		return verifyClubPin(
			pin,
			authMeta.value.clubPinHash,
			authMeta.value.clubPinSalt
		);
	};

	const updateInactivityMinutes = async (
		minutes: number
	): Promise< void > => {
		if ( ! authMeta.value ) {
			return;
		}
		const clamped = Math.max( 1, Math.min( 120, Math.round( minutes ) ) );
		const updated: DeviceAuthMetaRecord = {
			...authMeta.value,
			inactivityMinutes: clamped,
		};
		await offlineDb.device_meta.put( updated );
		authMeta.value = updated;
		resetInactivityTimer();
	};

	const selectProfile = ( memberId: number | null ): void => {
		activeProfileId.value = memberId;
		if ( typeof sessionStorage !== 'undefined' ) {
			if ( memberId !== null ) {
				sessionStorage.setItem(
					ACTIVE_PROFILE_STORAGE_KEY,
					String( memberId )
				);
			} else {
				sessionStorage.removeItem( ACTIVE_PROFILE_STORAGE_KEY );
			}
		}
		resetInactivityTimer();
	};

	const clearActiveProfile = (): void => {
		selectProfile( null );
	};

	const updateActiveProfileAvatar = async (
		avatar: MemberAvatarConfig
	): Promise< void > => {
		if ( ! activeProfile.value ) {
			return;
		}
		const targetMemberId = activeProfile.value.memberId;
		const stamped: MemberAvatarConfig = {
			...avatar,
			updated_at: new Date().toISOString(),
		};
		await offlineDb.profiles.update( targetMemberId, {
			avatar: stamped,
			avatarPendingSync: true,
		} );
		const idx = profiles.value.findIndex(
			( p ) => p.memberId === targetMemberId
		);
		if ( idx !== -1 && profiles.value[ idx ] ) {
			profiles.value[ idx ] = {
				...profiles.value[ idx ],
				avatar: stamped,
				avatarPendingSync: true,
			};
		}
		await refreshCounts();
	};

	const resetInactivityTimer = (): void => {
		if ( inactivityTimer ) {
			clearTimeout( inactivityTimer );
			inactivityTimer = null;
		}
		if (
			authMeta.value?.mode !== 'club' ||
			activeProfileId.value === null
		) {
			return;
		}
		const delayMs =
			( authMeta.value.inactivityMinutes || 15 ) * 60 * 1000;
		inactivityTimer = setTimeout( () => {
			clearActiveProfile();
			onInactivityLockCallback?.();
		}, delayMs );
	};

	const startInactivityMonitor = ( onLock: () => void ): void => {
		onInactivityLockCallback = onLock;
		if (
			inactivityListenersAttached ||
			typeof window === 'undefined'
		) {
			return;
		}
		const handleActivity = () => resetInactivityTimer();
		window.addEventListener( 'pointerdown', handleActivity, {
			passive: true,
		} );
		window.addEventListener( 'keydown', handleActivity, { passive: true } );
		window.addEventListener( 'touchstart', handleActivity, {
			passive: true,
		} );
		inactivityListenersAttached = true;
	};

	const lockAndPurge = async ( reason: string ): Promise< void > => {
		await purgeAllOfflineData();
		await offlineDb.device_meta.put( {
			key: 'sync_state',
			catalogVersion: '',
			lastSyncAt: null,
			lastServerTime: null,
			isLocked: true,
			lockReason: reason,
		} );
		clearActiveProfile();
		await loadFromDb();
	};

	const resetDeviceCompletely = async (): Promise< void > => {
		await purgeAllOfflineData();
		clearActiveProfile();
		await loadFromDb();
	};

	return {
		isInitialized,
		authMeta,
		syncState,
		profiles,
		activeProfileId,
		activeProfile,
		pendingOutboxCount,
		pendingGamesCount,
		pendingAvatarsCount,
		totalPendingCount,
		storageDiagnostic,
		isActivated,
		mode,
		isLocked,
		lockReason,
		catalogVersion,
		hasInitialSync,
		loadFromDb,
		refreshCounts,
		refreshStorageDiagnostic,
		requestPersistentStorage,
		saveActivationMeta,
		updateClubPin,
		verifyPin,
		updateInactivityMinutes,
		selectProfile,
		clearActiveProfile,
		updateActiveProfileAvatar,
		startInactivityMonitor,
		lockAndPurge,
		resetDeviceCompletely,
	};
} );
