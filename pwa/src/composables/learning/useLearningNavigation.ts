import { computed } from 'vue';
import { getActiveLearningDataProvider } from '@/services/learning/LearningDataProvider';

export function useLearningNavigation() {
	const isOffline = computed(
		() => getActiveLearningDataProvider()?.mode === 'offline'
	);

	const basePrefix = computed( () =>
		isOffline.value ? '/apprendre' : '/tabs/apprentissage'
	);

	const hubPath = computed( () => basePrefix.value );
	const coursListPath = computed( () => `${ basePrefix.value }/cours` );
	const coursPath = ( id: number | string ): string =>
		`${ basePrefix.value }/cours/${ id }`;
	const contenuPath = ( id: number | string ): string =>
		`${ basePrefix.value }/contenu/${ id }`;

	return {
		isOffline,
		basePrefix,
		hubPath,
		coursListPath,
		coursPath,
		contenuPath,
	};
}
