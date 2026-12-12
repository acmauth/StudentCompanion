<script lang="ts">
	import LinkCard from '$src/lib/faculty/quickLinks/LinkCard.svelte';
	import { onMount } from 'svelte';
	import { universisGet } from '$services/dataService';
	import SubPageHeader from '$common/SubPageHeader.svelte';
	// import departmentLogo from '$assets/homepage/quickLinks/departmentLogo.png';
	import elearningLogo from '$assets/homepage/quickLinks/elearningLogo.png';
	import webmailLogo from '$assets/homepage/quickLinks/webmailLogo.png';
	import itLogo from '$assets/homepage/quickLinks/itLogo.png';
	import sisLogo from '$assets/homepage/quickLinks/sisLogo.png';
	import campingLogo from '$assets/homepage/quickLinks/campingLogo.png';
	import webrescomLogo from '$src/lib/faculty/assets/webrescomLogo.png';
	import { t } from '$methods/i18n';
	import { getHomepageCache } from '$src/routes/pages/faculty/homepage/homepageCache';

	let homepageCache = getHomepageCache();

	let links = [
		{
			linktitle: homepageCache?.departmentName,
			linkaddress: homepageCache?.departmentWebsite,
			imagelink: undefined
		},
		{
			linktitle: $t('links.club'),
			linkaddress: 'https://www.pfl.auth.gr',
			imagelink: undefined
		},
		{
			linktitle: $t('links.gym'),
			linkaddress: 'https://gym.auth.gr/reservations/',
			imagelink: undefined
		},
		{
			linktitle: $t('faculty.links.webrescom'),
			linkaddress: "https://webrescom.rc.auth.gr",
			imagelink: webrescomLogo
		},
		{
			linktitle: $t('links.sis'),
			linkaddress: 'https://faculty.auth.gr',
			imagelink: sisLogo
		},
		{
			linktitle: $t('links.mail'),
			linkaddress: 'https://webmail.auth.gr',
			imagelink: webmailLogo
		},
		{
			linktitle: $t('links.itc'),
			linkaddress: 'https://it.auth.gr',
			imagelink: itLogo
		},
		{
			linktitle: $t('links.camping'),
			linkaddress: 'https://camping.auth.gr/en/',
			imagelink: campingLogo
		},
	];
</script>

<ion-page>
	<SubPageHeader title={$t('links.title')} stackedNav />
	<ion-content>
		<div class="ion-padding" style="margin-bottom: 4rem;">
			{#each links as { linktitle, linkaddress, imagelink }}
			<LinkCard {linktitle} {linkaddress} {imagelink} />
			{/each}
		</div>
	</ion-content>
</ion-page>
