<script lang="ts">
	import ErrorLandingCard from '$common/ErrorLandingCard.svelte';
	import { neoUniversisGet } from '$services/dataService';
	import { locale, t } from '$methods/i18n';
	import { logOut } from '$services/authentication/logOut';
	import IonPage from 'ionic-svelte/components/IonPage.svelte';
	import InfoItem from '$src/routes/pages/faculty/homepage/personalInfo/InfoItem.svelte';
	import PersonSkeleton from '$src/routes/pages/faculty/homepage/personalInfo/PersonSkeleton.svelte';
	import Settings from '$src/routes/pages/faculty/homepage/personalInfo/SettingsPage.svelte';	
	import SubPageHeader from '$common/SubPageHeader.svelte';
	import { getHomepageCache } from '$src/routes/pages/faculty/homepage/homepageCache';

	// Keep personal info
	let amd: string = '';
	let email: String = '';
	let familyName: String = '';
	let givenName: String = '';
	let username: String = '';
	let departmentName: String = '';
	let expertise: string = '';
	let specialty: string = '';
	let category: string = '';
	let workPhone: string | null = '';
	let personalWebsite: string | null = '';

	// Get personal details and department details

	async function getPersonalInfo(locale: string) {
		let expandedLocale = locale == 'el' ? '' : '($expand=locale)';

		let homepageCache = getHomepageCache();

		if (homepageCache) {
			amd = homepageCache.amd;
			email = homepageCache.email;
			username = email.split('@')[0];
			familyName = homepageCache.familyName;
			givenName = homepageCache.givenName;
			departmentName = homepageCache.departmentName;
			expertise = homepageCache.professorExpertise;
			specialty = homepageCache.professorSpecialty;
			category = homepageCache.professorCategory;
			workPhone = homepageCache.workPhone;
			personalWebsite = homepageCache.personalWebsite;
		} else {
			let personalData = await neoUniversisGet(
				'instructors/me?$expand=department' + expandedLocale,
				{ lifetime: 86000 }
			);

			amd = personalData.instructorCode;
			familyName = expandedLocale === ''
				? personalData.familyName
				: personalData.locale?.familyName ?? personalData.familyName;
			givenName = expandedLocale === ''
				? personalData.givenName
				: personalData.locale?.givenName ?? personalData.givenName;
			departmentName = expandedLocale === ''
				? personalData.department.name
				: personalData.department?.locale?.name ?? personalData.department.name;
			category = expandedLocale === '' ? personalData.category : personalData.locale.category;
			specialty = expandedLocale === '' ? personalData.specialty : (personalData.locale.specialty ?? personalData.specialty);
			expertise = expandedLocale === '' ? personalData.expertise : (personalData.locale.expertise ?? personalData.expertise);
			email = personalData.email;
			username = email.split("@")[0];
			workPhone = personalData.workPhone; //let it be null
			personalWebsite = personalData.url; //let it be null
		}
	}
</script>

<IonPage>
	<SubPageHeader title={$t('settings.personal')} stackedNav />
	<ion-content fullscreen={true}>

		{#await getPersonalInfo($locale)}
			<PersonSkeleton />
		{:then}
			<InfoItem
				{amd}
				{email}
				{familyName}
				{givenName}
				{username}
				{departmentName}
				{expertise}
				{specialty}
				{category}
				{workPhone}
				{personalWebsite}
			/>
		{:catch error}
			<ErrorLandingCard errorMsg={error.message} />
		{/await}
		<Settings {logOut} />
	</ion-content>
</IonPage>

<style>
	ion-content {
		--padding-end: 0.6rem;
		--padding-start: 0.6rem;
	}
</style>
