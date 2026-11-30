export type HomepageData = {
	givenName: string;
	gender: string;
	departmentName: string;
	departmentWebsite: string;
	professorCategory: string;
	professorSpecialty: string;
	professorExpertise: string;
	numberOfStudents: number;
	numberOfCourses: number;
	amd: string;
	birthDate: string;
	email: string;
	username: string;
	familyName: string;
	workPhone: string | null;
	personalWebsite: string | null;
	locale: string;
	numStudents: number;
};

// Module-level singleton: survives across homepage.svelte mounts/unmounts
// (tab navigation remounts the component) so repeat visits can render
// instantly from the last known data while a background refresh runs.
let cached: HomepageData | null = null;

export function getHomepageCache(): HomepageData | null {
	return cached;
}

export function setHomepageCache(data: HomepageData) {
	cached = data;
}
