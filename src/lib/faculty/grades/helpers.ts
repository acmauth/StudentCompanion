import { writable } from 'svelte/store';
import { get } from 'svelte/store';
import { t } from '$methods/i18n';

export const flipped = writable(false);

export function getSemester(semester: any, lang: string) {

	const translate = get(t);
	if (semester == 1) return translate('faculty.progress.fall_semester');
	else if (semester == 2) return translate('faculty.progress.spring_semester');

}
