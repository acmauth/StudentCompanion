<script lang="ts">
  	import IonTabs from '$common/AristomateTabBar.svelte';
	import { home, homeOutline, restaurantOutline, restaurant, mapOutline, calendarClearOutline, calendarClear, map, statsChart, statsChartOutline } from 'ionicons/icons';
	import { onMount } from 'svelte';
	import initializeNotifications from '$services/notifications/push/core';
	import { webmailLoggedIn as webmailAuthenticated} from '$services/webmail/userCredsFlagStore';
	// import { handleChangedPermission } from '$services/notifications/calendar/exactAlarmPermissionStore';

	// Routes
	$: restaurantIcon = activeTab === 'menu' ? restaurant : restaurantOutline;
	$: mapIcon = activeTab === 'maps' ? map : mapOutline;
	$: statsChartIcon = activeTab === 'grades' ? statsChart : statsChartOutline;
	$: calendarIcon = activeTab === 'calendar' ? calendarClear : calendarClearOutline;
	$: homeIcon = activeTab === "homepage" ? home : homeOutline;

	$: bottomNav = [
		{
			// WARNING: Translated labels cause race condition!!!!
			// label: $t('navigation.maps'),
			icon: mapIcon,
			tab: 'maps',
			path: '/pages/faculty/maps'
		},
		{
			// label: $t('navigation.club'),
			icon: restaurantIcon,
			tab: 'menu',
			path: '/pages/faculty/menu'
		},
		{
			// label: $t('navigation.home'),
			icon: homeIcon,
			tab: 'homepage',
			path: '/pages/faculty/homepage'
		},
		// TODO faculty: enable once the faculty grades and calendar pages exist
		// {
		// 	// label: $t('navigation.progress'),
		// 	icon: statsChartIcon,
		// 	tab: 'grades',
		// 	path: '/pages/faculty/grades'
		// },
		// {
		// 	// label: $t('navigation.calendar'),
		// 	icon: calendarIcon,
		// 	tab: 'calendar',
		// 	path: '/pages/faculty/calendar'
		// }
	];

	let activeTab = 'homepage';

	const handleTabChange = (event: any) => {
		activeTab = event.detail.tab;
	};

	const logsStuff = () => {};

	onMount(async ()=>{
		if ($webmailAuthenticated) {
			await initializeNotifications();
		}

		// TODO faculty: re-enable with the calendar tab
		// reschedule calendar notifications if the exact alarm permission changes
		// handleChangedPermission();
	});

</script>

<IonTabs slot="bottom" tabs={bottomNav} ionTabsWillChange={logsStuff} ionTabsDidChange={handleTabChange}>
	<slot />
</IonTabs>
