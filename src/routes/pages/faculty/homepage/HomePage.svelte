<script lang="ts">
	import { neoUniversisGet } from '$services/dataService';
	import { locationOutline, shield, calendarOutline, linkOutline, barbellOutline, addOutline, ellipsisHorizontal } from 'ionicons/icons';
	import { register } from 'swiper/element/bundle';
	import { navController } from '$common/stackedNav';
	import PersonalInfo from '$src/routes/pages/faculty/homepage/personalInfo/PersonalInfoPage.svelte';
	import RecentItems from '$src/lib/faculty/recents/RecentsList.svelte';
	import HomepageSkeleton from '$src/routes/pages/faculty/homepage/HomepageSkeleton.svelte';
	import { goto } from '$app/navigation';
	import { getVocativeCase } from '$methods/format/getVocativeCase';
	import { removeDiacritics } from '$methods/format/removeDiacritics';
	import ErrorLandingCard from '$common/ErrorLandingCard.svelte';
	import { getLocale, t } from '$methods/i18n';
	import WalletCard from '$src/lib/faculty/wallet/WalletCard.svelte';
	import { EventStore } from '$components/calendar/event/eventStore';
	import type { Event } from '$components/calendar/event/event';
	import { getEventTypeValue } from '$components/calendar/event/event';
	import { buildCalendarWeeks, type DayObject } from '$lib/faculty/calendar/calendarUtils';
	import { getNextOccurrence } from '$components/calendar/calendarFunctions';
	import Links from '$src/routes/pages/faculty/homepage/quickLinks/QuickLinksPage.svelte';
	import Notifications from '$src/routes/pages/faculty/homepage/notifications/NotificationsPage.svelte';
	import { registerPlugin, Capacitor } from '@capacitor/core';
	import { Browser } from '@capacitor/browser';
	import { locale } from '$methods/i18n';
	import AdBanner from '$src/routes/pages/faculty/homepage/AdBanner.svelte';
	import { getHomepageCache, setHomepageCache } from '$src/routes/pages/faculty/homepage/homepageCache';
	import AvatarPreview from '$components/homepage/avatar/AvatarPreview.svelte';
	import { avatarStore } from '$methods/avatar/avatarStore';
	import { onMount } from 'svelte';

	// Register the custom AppLauncher plugin
	const AppLauncherPlugin = registerPlugin('AppLauncherPlugin');

	register();
	// Get upcoming events (next 3 events), resolving each repeated event to its
	// next occurrence on or after now instead of its original (possibly past) start.
	// Intentionally one card per event id (not one per occurrence) - a daily
	// event happening tomorrow and the day after still only takes one slot here.
	$: upcomingEvents = $EventStore
		.map((event: Event) => {
			const occurrence = getNextOccurrence(event, new Date());
			return occurrence ? { ...event, slot: occurrence } : null;
		})
		.filter((event: Event | null): event is Event => event !== null)
		.sort((a: Event, b: Event) => new Date(a.slot.start).getTime() - new Date(b.slot.start).getTime())
		.slice(0, 3);

	// Mini calendar state
	let currentDate = new Date();
	let miniMonth = currentDate.getMonth();
	let miniYear = currentDate.getFullYear();
	let miniWeeks: DayObject[][];

	miniWeeks = buildCalendarWeeks(miniMonth, miniYear, $EventStore);

	function formatEventDate(date: Date): string {
		const eventDate = new Date(date);
		const today = new Date();
		const tomorrow = new Date(today);
		tomorrow.setDate(tomorrow.getDate() + 1);

		if (eventDate.toDateString() === today.toDateString()) {
			return $t('homepage.today');
		} else if (eventDate.toDateString() === tomorrow.toDateString()) {
			return $t('homepage.tomorrow');
		} else {
			return eventDate.toLocaleDateString(getLocale(), { month: 'short', day: 'numeric' });
		}
	}

	async function openCapacitorSite() {
		await Browser.open({ url: 'https://gym.auth.gr/reservations/' });
	};

	function formatEventTime(date: Date): string {
		return new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	}

	let givenName = '';
	let gender = '';
	let departmentName = '';
	let departmentWebsite = ''; //used in quickLinks.svelte
	let professorCategory = '';
	let professorSpecialty = '';
	let professorExpertise = '';
	let numberOfCourses = 0;
	let numberOfStudents = 0;

	let amd = '' //Αριθμός Μητρώου Διδάσκοντα
	let birthDate = '';
	let email = '';
	let username = '';
	let familyName = '';
	let workPhone: string | null = '';
	let personalWebsite: string | null = '';


	async function handleCampusSafetyClick() {
		
		const packageName = 'gr.auth.android.incidentmanager';
		const playStoreUrl = `https://play.google.com/store/apps/details?id=${packageName}&hl=el`;

		const isAndroid = Capacitor.getPlatform() === 'android';

		if (isAndroid) {
			try {
				// Try to launch the app directly using our custom plugin
				const result = await AppLauncherPlugin.launchApp({ packageName });
				
				if (!result.launched) {
					// App not installed, open Play Store
					window.location.href = `market://details?id=${packageName}`;
				}
			} catch (err) {
				console.error('Error launching app:', err);
				window.location.href = `market://details?id=${packageName}`;
			}
		} else {
			// For other platforms, go to Play Store
			window.location.href = playStoreUrl;
		}
	}

	async function getInfo(locale: string) {
		/*if($EventStore.length === 0) 
			fetchUniversisEvents();*/
		
		let expandedLocale = locale == 'el' ? '' : '($expand=locale)';

		let personalData = await neoUniversisGet(
			'instructors/me?$expand=department'+expandedLocale+',students($top=-1),person',
			{ lifetime: 3600 }
		);

		let courses = (await neoUniversisGet(
			'instructors/me/currentClasses',
			{ lifetime: 3600 }
		)).value

		givenName = expandedLocale === '' ? personalData.givenName : personalData.locale.givenName;
		gender = personalData.gender.id;
		departmentName = expandedLocale === '' ? personalData.department?.name || 'Αδυναμία φόρτωσης' : personalData.department?.locale.name || 'Αδυναμία φόρτωσης';
		departmentWebsite = personalData.department?.url
		professorCategory = expandedLocale === '' ? personalData.category : personalData.locale.category;
		professorSpecialty = expandedLocale === '' ? personalData.specialty : (personalData.locale.specialty ?? personalData.specialty);
		professorExpertise = expandedLocale === '' ? personalData.expertise : (personalData.locale.expertise ?? personalData.expertise);
		numberOfStudents = personalData.students.length
		numberOfCourses = courses.length
		amd = personalData.instructorCode;
		birthDate = personalData.person?.birthDate?.slice(0, 10) ?? '';
		email = personalData.email;
		familyName = expandedLocale === '' ? personalData.familyName : personalData.locale.familyName;
		username = email.split("@")[0];
		workPhone = personalData.workPhone; //let it be null
		personalWebsite = personalData.url; //let it be null

		setHomepageCache({
			givenName,
			gender,
			departmentName,
			departmentWebsite,
			professorCategory,
			professorSpecialty,
			professorExpertise,
			numberOfStudents,
			numberOfCourses,
			amd,
			birthDate,
			email,
			username,
			familyName,
			workPhone,
			personalWebsite,
			locale
		});
	}

	const currentHour = new Date().getHours();
	let greeting: string;
	$: greeting = currentHour < 12
		? $t('homepage.goodmorning')
		: currentHour < 18
			? $t('homepage.goodafternoon')
			: $t('homepage.goodevening');

	// Render instantly from the last known data (if any) while getInfo()
	// silently refreshes in the background; only show the skeleton when
	// there's nothing cached yet, or the locale changed since it was cached.
	const cachedHomepageData = getHomepageCache();
	let loading = !cachedHomepageData || cachedHomepageData.locale !== $locale;
	let loadError: any = null;

	if (cachedHomepageData) {
		givenName = cachedHomepageData.givenName;
		gender = cachedHomepageData.gender;
		departmentName = cachedHomepageData.departmentName;
		professorCategory = cachedHomepageData.professorCategory;
		professorExpertise = cachedHomepageData.professorExpertise;
		professorSpecialty = cachedHomepageData.professorSpecialty;
		numberOfCourses = cachedHomepageData.numberOfCourses;
		numberOfStudents = cachedHomepageData.numberOfStudents;
		amd = cachedHomepageData.amd
		birthDate = cachedHomepageData.birthDate;
		email = cachedHomepageData.email;
		username = cachedHomepageData.username;
		familyName = cachedHomepageData.familyName;
		workPhone = cachedHomepageData.workPhone;
		personalWebsite = cachedHomepageData.personalWebsite;
	}

	async function refreshInfo(locale: string) {
		try {
			await getInfo(locale);
			loadError = null;
		} catch (err) {
			console.log(err);
			loadError = err;
		} finally {
			loading = false;
		}
	}

	$: refreshInfo($locale);
</script>

<ion-page>

	<ion-content id="homepage_content" fullscreen={false} >
		{#if loadError}
		<ErrorLandingCard errorMsg={loadError} />
		{:else if false} 
		<HomepageSkeleton />
		{:else}
		<div id="scrolled_content">
			<div class="personal-section">
				<div class="info-container">
					<div class="header ion-activatable" on:click={() => {navController.push(PersonalInfo);}} aria-hidden>
						<ion-ripple-effect/>
						<div class="welcome">
							<h5 style="color: var(--ion-color-medium) !important; padding-left: 0.2rem;"><span style="font-size: 0.8em; font-weight: normal;">{greeting},</span> <br/> <span style="color: var(--ion-color-dark-tint);"><b>{getVocativeCase(givenName)}</b></span>
							</h5>
						</div>
						
						<div>
					</div>
					</div>
					<div class="settings-icon-container ion-activatable" on:click={() => {navController.push(PersonalInfo);}} aria-hidden>
						<ion-ripple-effect/>
						<AvatarPreview size={54} config={$avatarStore}/>
					</div>

				</div>

			</div>

			<div class="wallet-section" style="margin: 0 0 1.5rem 0;">
				<WalletCard 
				{departmentName}
				{professorCategory}
				{numberOfStudents}
				{numberOfCourses}
				/>
			</div>
			
			<div class="services-section">
				<div class="service-buttons-grid">
					<div class="service-button ion-activatable" on:click={() => {navController.push(Links);}} aria-hidden>
						<ion-icon icon={linkOutline} color="primary" class="service-button-icon"></ion-icon>
						<ion-ripple-effect></ion-ripple-effect>
					</div>
					<div class="service-button ion-activatable" on:click={handleCampusSafetyClick} aria-hidden>
						<ion-icon icon={shield} color="danger" class="service-button-icon"></ion-icon>
						<ion-ripple-effect></ion-ripple-effect>
					</div>
					<div class="service-button ion-activatable" on:click={openCapacitorSite} aria-hidden>
						<ion-icon icon={barbellOutline} color="success" class="service-button-icon"></ion-icon>
						<ion-ripple-effect></ion-ripple-effect>
					</div>
				</div>
			</div>

		<div class="updates-section">
		<div style="margin-block: 1.5rem;">
			<div style="display: flex; justify-content: space-between; align-items: center;">
				<h4 class="middle-title" style="margin-bottom: 0.5rem;">{upcomingEvents.length > 0 ? $t('homepage.dontForget') : $t('homepage.allClear')}</h4>
				<div class="service-icon-container" on:click={() => {navController.push(Notifications);}}>
					<ion-icon icon={ellipsisHorizontal} style="font-size: 1.3rem; color: var(--ion-color-medium);"></ion-icon>
				</div>
			</div>
			<div style="margin-top: 0.5rem;">
				<RecentItems maxCards={6}/>
			</div>
		</div>
		</div>
		
		<div style="padding: 1.5rem 0 0 0;">
			<AdBanner departmentName={departmentName} semester="0"/>
		</div>

	</div>

	{/if}
</ion-content>
</ion-page>

<style>

	ion-content {
		--padding-start: 1.5rem;
		--padding-end: 1.5rem;
	}

	.personal-section {
		position: relative;
		margin: 0 0  0.5rem 0;
		/* background: radial-gradient( 
			ellipse at 72% -5%,
			#6d5ef2 0%,
			#4C3FD6 18%,
			#1D2A9C 42%,
			#0D1870 65%
		); */
		border-radius: 0 0 1.5rem 1.5rem;
	}

	.avatar {
		width: 3rem;
		margin-block-start: 0rem;
		margin-inline-end: 0rem;
	}

	.info-container {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		/* padding-bottom: 2rem; */
		position: relative;
			}

	.header {
		display: flex;
		align-items: center;
		flex: 1;
		overflow: hidden;
		border-radius: 16px;
		position: relative;
	}

	.welcome {
		display: flex;
		align-items: center;
	}


	.settings-icon-container {
		display: flex;
		align-items: center;
		cursor: pointer;
		position: relative;
		border-radius: 150px;
		overflow: hidden;
		padding: 4px;
	}

	.service-icon-container {
		display: flex;
		align-items: center;
		cursor: pointer;
	}


	.service-buttons-grid {
		display: grid;
		grid-template-columns: 1fr 1fr 1fr;
		gap: 1rem;
		position: relative;
	}

	:global(body.dark) .service-button {
		background: var(--app-color-primary) !important;
	}

	.service-button {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		padding: 0.5rem 1rem;
		border-radius: 3rem;
		cursor: pointer;
		transition: all 0.2s ease;
		background: var(--app-color-map-input);
		/* border: 1px solid var(--ion-color-light-shade); */
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
		position: relative;
		overflow: hidden;
		backdrop-filter: blur(12px);
		/* -webkit-backdrop-filter: blur(12px); Safari */
		/* border: 1px solid rgba(255, 255, 255, 0.25); */
		/* border-top: 1px solid rgba(255, 255, 255, 0.45); light hits top edge */
	}

	.service-button:active {
    background: rgba(255, 255, 255, 0.2);
    box-shadow:
        0 2px 8px rgba(0, 0, 0, 0.1),
        inset 0 1px 0 rgba(255, 255, 255, 0.3);
    transform: scale(0.97);
}

	.service-button-icon {
		font-size: 1.5rem;
		pointer-events: none;
	}


	.services-section {
		/* padding-top: 2.5rem !important; */
		transition: margin-top 0.6s ease;
	}

	.middle-title {
		margin: 0 0 0.625rem 0;
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--ion-color-medium);
	}

	.events-container {
  display: flex;
  flex-direction: row;
  gap: 0.75rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
  scrollbar-width: none;
  -ms-overflow-style: none;
  /* bleed past ion-content's padding so cards can scroll fully off-screen */
  margin-inline: -1.5rem;
  padding-inline: 1.5rem;
}

.events-container::-webkit-scrollbar {
  display: none;
}



.event-card {
  position: relative;
  min-width: 185px;
  flex-shrink: 0;
  border-radius: 1rem;
  padding: 0.875rem;
  cursor: pointer;
  overflow: hidden;
  border: none;
  color: white;
}

.event-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
  gap: 0.5rem;
}

.event-type-badge {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 0.2rem 0.5rem;
  border-radius: 0.3rem;
  background: rgba(255, 255, 255, 0.25);
  color: white;
  flex-shrink: 1;
  min-width: 0;
  max-width: 60px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.event-time-top {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.85);
  font-weight: 500;
  text-align: right;
}

.event-title {
  margin: 0 0 0.625rem 0;
  font-size: 1rem;
  font-weight: 700;
  color: white;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
  display: -webkit-box;
white-space: nowrap; /* Don't forget this one */
  -webkit-box-orient: vertical;
}

.event-footer {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.25);
}

.event-detail-item {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  
}

.event-footer-icon {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.8);
  flex-shrink: 0;
}

.event-footer-text {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.no-events-card {
  position: relative;
  display: flex;
  align-items:center;
  justify-content: space-between;
  gap: 1rem;
  border-radius: 1rem;
  margin-block: 2rem;
  cursor: pointer;
  overflow: hidden;
}

.no-events-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
}

.no-events-icon {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  font-size: 1.3rem;
}

.no-events-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.no-events-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--ion-text-color);
}

/*
.no-events-cta {
  position:relative;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ion-color-primary);
  padding: 0.4rem 0.6rem;
  border-radius: 0.6rem;
  background: rgba(var(--ion-color-primary-rgb), 0.12);
}

.no-events-cta ion-icon {
  font-size: 1rem;
}*/


.section-title-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.625rem;
}

.section-title-row .middle-title {
    margin-bottom: 0;
    white-space: nowrap;
    flex-shrink: 0;
}

.zigzag-line {
    display: block;
    width: 100%;
    flex: 1;
    height: 10px;
    color: var(--ion-color-medium);
}
	
</style>