<script lang="ts">
	import { onMount } from 'svelte';
	import { register } from 'swiper/element/bundle';
	import IonPage from 'ionic-svelte/components/IonPage.svelte';
	import * as allIonicIcons from 'ionicons/icons';
	import { getMenu, type MenuDay } from '$services/scrapers/menu/scraper';
	import SubPageHeader from '$common/SubPageHeader.svelte';
	import MenuSkeleton from '$components/menu/MenuSkeleton.svelte';
	import MealReservations from '$components/menu/reservations/MealReservations.svelte';
	import type { Meal } from '$services/reservations/types';
	import { locale, t } from '$methods/i18n';
	import appConfig from '$src/app.config';

	register();

	let cafeteriaData: string[] = [];
	let cafeteriaDates: (string | null)[] = [];
	let breakfastData: string = '';
	let lunchData: string = '';
	let dinnerData: string = '';
	let title: string = $t('menu.todaysMenu');
	let defaultSlideIndex: number = 0;

	// Weekday keys (index order matches cafeteriaData/cafeteriaDates and menu.<day> i18n keys)
	const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

	// Meal tabs shown above the swiper (index order matches the swiper slide order)
	const mealTabs: Meal[] = ['breakfast', 'lunch', 'dinner'];
	const mealIcons = [allIonicIcons.cafeOutline, allIonicIcons.restaurantOutline, allIonicIcons.moonOutline];
	// Filled variants mark the selected tab
	const mealIconsActive = [allIonicIcons.cafe, allIonicIcons.restaurant, allIonicIcons.moon];
	let activeMealKey: Meal = mealTabs[0];


	const TIME_RANGE_RE = /\d{1,2}[:.]\d{2}\s*[–—-]\s*\d{1,2}[:.]\d{2}/;

	function markHoursParagraphs(html: string): string {
		if (!html || typeof DOMParser === 'undefined') return html;
		try {
			const doc = new DOMParser().parseFromString(html, 'text/html');
			doc.body.querySelectorAll('p').forEach((p) => {
				const text = (p.textContent || '').trim();
				const isCandidate = p.previousElementSibling?.tagName === 'H2' || TIME_RANGE_RE.test(text);
				if (!isCandidate) return;
				const match = text.match(TIME_RANGE_RE);
				if (match) {
					p.textContent = match[0];
					p.classList.add('menu-hours');
				} else {
					p.remove();
				}
			});
			return doc.body.innerHTML;
		} catch {
			return html;
		}
	}

	// The "full" day HTML leads with its own date line (e.g. "📅 29/06/2026").
	// Pull that out so it can sit next to the weekday name in the accordion
	// header instead of being hidden inside the collapsed content.
	const DATE_RE = /\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/;

	function extractLeadingDate(html: string): { date: string | null; html: string } {
		if (!html || typeof DOMParser === 'undefined') return { date: null, html };
		try {
			const doc = new DOMParser().parseFromString(html, 'text/html');
			const first = doc.body.firstElementChild;
			const match = first?.tagName === 'P' ? (first.textContent || '').match(DATE_RE) : null;
			if (!match) return { date: null, html };
			first!.remove();
			return { date: match[0], html: doc.body.innerHTML };
		} catch {
			return { date: null, html };
		}
	}

	// Runs both cleanup passes on a day's "full" HTML.
	function prepareDayHtml(full: string): { date: string | null; html: string } {
		const { date, html } = extractLeadingDate(full);
		return { date, html: markHoursParagraphs(html) };
	}

	// Applies prepareDayHtml() across a week and assigns both cafeteriaData and
	// cafeteriaDates together, so Svelte only sees one update per array.
	function applyWeekHtml(days: MenuDay[]) {
		const prepared = days.map((day) => prepareDayHtml(day.full));
		cafeteriaData = prepared.map((p) => p.html);
		cafeteriaDates = prepared.map((p) => p.date);
	}

	// Switch the swiper to the tapped meal tab
	function handleSegmentChange(key: string | number | undefined) {
		const idx = mealTabs.indexOf(key as Meal);
		if (idx < 0) return;
		activeMealKey = mealTabs[idx];
		const swiperEl = document.querySelector('swiper-container') as any;
		if (idx >= 0 && swiperEl?.swiper) {
			swiperEl.swiper.slideTo(idx);
		}
	}

	// Determine today's index (0 for Monday, 6 for Sunday)
	const date = new Date();
	let today = date.getDay();
	// Convert from Sunday=0, Monday=1 to Monday=0, Sunday=6
	today = today === 0 ? 6 : today - 1;
	let today_weekday = date.toLocaleDateString(undefined, { weekday: 'long' });

	const hours = date.getHours();
	const mins = date.getMinutes();
	let now = ''; // Current meal
	let next = ''; // Next meal
	let closedForHolidays = false;

	// Seasonal emoji shown when the cafeteria is closed for holidays
	const month = date.getMonth(); // 0 = January, 11 = December
	let seasonalEmoji = '🏖️';
	if (month === 6 || month === 7) {
		seasonalEmoji = '🏖️'; // July - August
	} else if (month === 11 || month === 0) {
		seasonalEmoji = '🎄'; // December - January
	} else if (month === 2 || month === 3 || month === 4) {
		seasonalEmoji = '🐰'; // March - May
	}
		
	// Determine cafeteria status based on current time
	// Now we stay on today's menu all day until midnight
	// Open hours: 08:30-10:30 breakfast, 12:30-16:30 lunch, 18:00-21:00 dinner
	let tempClosed = false;
	const totalMinutes = hours * 60 + mins;
	if (totalMinutes >= 510 && totalMinutes < 630) {
		// 08:30 - 10:30
		now = $t('menu.breakfast');
		next = $t('menu.lunch');
		defaultSlideIndex = 0; // Show breakfast
		tempClosed = false;
	} else if (totalMinutes >= 630 && totalMinutes < 750) {
		// 10:30 - 12:30
		now = $t('menu.lunch');
		next = $t('menu.dinner');
		defaultSlideIndex = 1; // Show lunch
		tempClosed = true;
	} else if (totalMinutes >= 750 && totalMinutes < 990) {
		// 12:30 - 16:30
		now = $t('menu.lunch');
		next = $t('menu.dinner');
		defaultSlideIndex = 1; // Show lunch
		tempClosed = false;
	} else if (totalMinutes >= 990 && totalMinutes < 1080) {
		// 16:30 - 18:00
		now = $t('menu.dinner');
		next = '';
		defaultSlideIndex = 2; // Show dinner
		tempClosed = true;
	} else if (totalMinutes >= 1080 && totalMinutes < 1260) {
		// 18:00 - 21:00
		now = $t('menu.dinner');
		next = '';
		defaultSlideIndex = 2; // Show dinner
		tempClosed = false;
	} else if (totalMinutes >= 1260) {
		// 21:00 - 24:00 (stay on today's dinner until midnight)
		now = $t('menu.dinner');
		next = '';
		tempClosed = true;
		defaultSlideIndex = 2; // Show dinner
	} else {
		// 00:00 - 08:30 (before breakfast opens)
		now = $t('menu.breakfast');
		next = $t('menu.lunch');
		tempClosed = true;
		defaultSlideIndex = 0; // Show breakfast
	}

	title = $t('menu.todaysMenu');

	$: menu = getMenu($locale);

	// Days currently rendered; the cached copy is replaced when the fresh one arrives
	let appliedDays: MenuDay[] | null = null;
	$: if ($menu.days && $menu.days !== appliedDays) applyMenu($menu.days);

	function applyMenu(days: MenuDay[]) {
		applyWeekHtml(days);
		breakfastData = markHoursParagraphs(days[today]?.breakfast || '');
		lunchData = markHoursParagraphs(days[today]?.lunch || '');
		dinnerData = markHoursParagraphs(days[today]?.dinner || '');
		appliedDays = days;
	}

	function formatDate(date: Date){
		//Format date object into dd/mm/yyyy
		return  String(date.getDate()).padStart(2, '0') + '/' +
				String(date.getMonth() + 1).padStart(2, '0') + '/' +
				date.getFullYear();
	}

	type CrowdLevel = 'quiet' | 'moderate' | 'busy' | 'crowded';
	const CROWD_COLORS: Record<CrowdLevel, string> = {
		quiet: 'success',
		moderate: 'warning',
		busy: 'orange',
		crowded: 'danger'
	};

	const CROWD_PERSONS: Record<CrowdLevel, number> = { quiet: 1, moderate: 2, busy: 3, crowded: 4 };
	const CROWD_LEVELS = Object.keys(CROWD_COLORS) as CrowdLevel[];

	// null = unknown, closed or failed to load: the chip is hidden
	let crowdLevel: CrowdLevel | null = null;

	async function loadCrowd() {
		try {
			const response = await fetch(`${appConfig.crowd.apiBase}?place_code=dining-auth`);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const { level } = await response.json();
			// const level = "crowded"; // Hardcoded for testing; replace with the line above in production
			crowdLevel = level in CROWD_COLORS ? (level as CrowdLevel) : null;
		} catch (error) {
			console.error('Failed to fetch crowd level:', error);
			crowdLevel = null;
		}
	}

	onMount(loadCrowd);

	// Initialize swiper when data is loaded
	$: if (appliedDays && typeof window !== 'undefined') {
		// Wait for the DOM to be ready and data to be loaded
		setTimeout(() => {
			const swiperEl = document.querySelector('swiper-container') as any;
			if (swiperEl && swiperEl.swiper) {
				// Update existing swiper
				swiperEl.swiper.update();
				swiperEl.swiper.slideTo(defaultSlideIndex);
				activeMealKey = mealTabs[defaultSlideIndex];
			} else if (swiperEl) {
				// Initialize swiper with custom configuration
				const swiperParams = {
					pagination: {
						clickable: true,
					},
					spaceBetween: 20,
					initialSlide: defaultSlideIndex,
					autoHeight: true, // Enable auto-height to adjust to content
				};

				Object.assign(swiperEl, swiperParams);
				swiperEl.initialize();
				activeMealKey = mealTabs[defaultSlideIndex];
			}

			// Keep the meal segment control in sync when the user swipes manually
			if (swiperEl && !swiperEl.__mealSyncBound) {
				swiperEl.__mealSyncBound = true;
				swiperEl.addEventListener('swiperslidechange', (e: any) => {
					const idx = e.detail?.[0]?.activeIndex;
					if (typeof idx === 'number' && mealTabs[idx]) {
						activeMealKey = mealTabs[idx];
					}
				});
			}
		}, 100);
	}

	$: closedForHolidays = $menu.clubOpen === false;
	$: todayKey = today_weekday.toLowerCase();

	// Header chip: a short status, then the crowd level while open. Hours are left out,
	// since each meal's tab already shows them.
	$: isOpen = !closedForHolidays && !tempClosed;
	$: showCrowd = crowdLevel !== null && isOpen;
	$: chipStatus = $menu.stale ? 'cached' : isOpen ? 'open' : 'closed';
	$: chipColor =
		chipStatus === 'cached' ? 'warning' : !isOpen ? 'danger' : crowdLevel ? CROWD_COLORS[crowdLevel] : 'success';
	$: chipLabel = [$t(`menu.status.${chipStatus}`), showCrowd && crowdLevel ? $t(`crowd.${crowdLevel}.label`) : '']
		.filter(Boolean)
		.join(', ');
</script>

<ion-page>
    <ion-header collapse="condense" mode="ios">
        <ion-toolbar mode="md">
            <ion-title size="large">{$t('menu.title')}</ion-title>
			<ion-chip slot="end" color={chipColor} id="crowdness-chip" aria-label={chipLabel}>
				{#if chipStatus === 'cached'}
					<ion-icon class="status-icon" icon={allIonicIcons.cloudOfflineOutline}></ion-icon>
				{/if}
				<ion-label class="status-label">{$t(`menu.status.${chipStatus}`)}</ion-label>
				{#if showCrowd && crowdLevel}
					<span class="crowd-persons">
						{#each Array(CROWD_PERSONS[crowdLevel]) as _}
							<ion-icon icon={allIonicIcons.man}></ion-icon>
						{/each}
					</span>
				{/if}
			</ion-chip>
        </ion-toolbar>
    </ion-header>
	<!-- Crowd details only when the chip shows the crowd level -->
	{#if showCrowd && crowdLevel}
		<ion-popover class="crowd-popover" trigger="crowdness-chip" triggerAction="click">
			<div class="crowd-card">
				<div class="crowd-header">
					<ion-icon
						class="crowd-icon"
						style="color: var(--ion-color-{CROWD_COLORS[crowdLevel]});"
						icon={allIonicIcons.people}
					></ion-icon>
					<strong>{$t(`crowd.${crowdLevel}.label`)}</strong>
					<ion-chip class="beta-chip">BETA</ion-chip>
				</div>
				<div class="crowd-meter">
					{#each CROWD_LEVELS as _, i}
						<span
							class="crowd-segment"
							style={i <= CROWD_LEVELS.indexOf(crowdLevel)
								? `background: var(--ion-color-${CROWD_COLORS[crowdLevel]});`
								: ''}
						></span>
					{/each}
				</div>
				<p>{$t(`crowd.${crowdLevel}.description`)}</p>
			</div>
		</ion-popover>
	{/if}
    <ion-content style="padding-top:0;">
		<!-- Floating button, outside the menu states so passes stay reachable while the menu loads or fails -->
		<MealReservations canReserve={!closedForHolidays} preferredMeal={activeMealKey} />
		{#if $menu.status === 'loading'}
			<MenuSkeleton />
		{:else if $menu.status === 'error'}
			<p>{$menu.error}</p>
		{:else}
				<div class="page-body">
					{#if !closedForHolidays}
					<ion-card>
							<div class="meal-tabs">
								<ion-segment value={activeMealKey} mode="ios" on:ionChange={(e) => handleSegmentChange(e.detail.value)}>
									{#each mealTabs as tabKey, i}
										<ion-segment-button value={tabKey}>
											<ion-icon icon={activeMealKey === tabKey ? mealIconsActive[i] : mealIcons[i]} />
											<ion-label>{$t(`menu.${tabKey}`)}</ion-label>
											{#if i === defaultSlideIndex && !tempClosed}
												<span class="now-dot" aria-label={$t('menu.now')} />
											{/if}
										</ion-segment-button>
									{/each}
								</ion-segment>
							</div>
							<ion-card-content class="swiper-card-content">
								<swiper-container
								init="false"
								pagination="true"
								pagination-clickable="true"
								space-between="20">
									<!-- Breakfast Slide -->
									<swiper-slide>
										<div class="meal-slide">
											<div class="formatted-menu">{@html breakfastData}</div>
										</div>
									</swiper-slide>
									<!-- Lunch Slide -->
									<swiper-slide>
										<div class="meal-slide">
											<div class="formatted-menu">{@html lunchData}</div>
										</div>
									</swiper-slide>
									<!-- Dinner Slide -->
									<swiper-slide>
										<div class="meal-slide">
											<div class="formatted-menu">{@html dinnerData}</div>
										</div>
									</swiper-slide>
								</swiper-container>
							</ion-card-content>
						</ion-card>
					{:else}
						<div class="empty-state">
							<div class="empty-state-emoji">{seasonalEmoji}</div>
							<!-- The header chip only says "closed", so say why here -->
							<p class="empty-state-message">{$t('menu.closedForHolidays')}</p>
						</div>
					{/if}
			<!-- </div> -->

				<!-- &nbsp; -->
				
				<h2 class="ion-padding-vertical">
					{$t('menu.week')}
				</h2>
				<ion-accordion-group expand="inset" value={closedForHolidays? undefined: todayKey}>
					{#each weekDays as day, i}
						<ion-accordion value={day}>
							<ion-item slot="header">
								<ion-label>{$t('menu.' + day)}{#if cafeteriaDates[i]}<span class="day-date">{cafeteriaDates[i]}</span>{/if}</ion-label>
								{#if cafeteriaDates[i] == formatDate(new Date())}<ion-badge class="today-badge">{$t('menu.today')}</ion-badge>{/if}
							</ion-item>
							<div class="formatted-menu-acc" slot="content">{@html cafeteriaData[i]}</div>
						</ion-accordion>
					{/each}
				</ion-accordion-group>
				</div>
		{/if}
	</ion-content>
</ion-page>

<style>
	/* Children align to the page gutter; none add their own inset. */
	ion-content {
		--padding-start: var(--app-page-gutter);
		--padding-end: var(--app-page-gutter);
	}

	ion-content :global(ion-card),
	ion-content :global(ion-accordion-group) {
		margin-inline: 0;
	}

	/* The header sits outside ion-content, so it spans the screen already. */
	ion-toolbar {
		--padding-start: var(--app-page-gutter);
		--padding-end: var(--app-page-gutter);
	}

	ion-title {
		padding-inline: 0;
	}

	#crowdness-chip {
		margin-inline: 0;
	}

	.swiper-card-content {
		padding: 0 !important;
	}

	.status-label {
		font-size: 0.85rem;
		font-weight: 600;
	}

	.status-icon {
		font-size: 1.1rem;
		margin: 0 0.3rem 0 0;
	}

	.crowd-persons {
		display: flex;
		margin-inline-start: 0.4rem;
	}

	.crowd-persons ion-icon {
		font-size: 1.3rem;
		margin: 0 -0.2rem;
	}

	.crowd-popover {
		--width: 260px;
		--border-radius: 1rem;
	}

	.crowd-card {
		padding: 1rem 1.1rem;
	}

	.crowd-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1.05rem;
	}

	.crowd-icon {
		font-size: 1.5rem;
	}

	.beta-chip {
		height: 1rem;
		min-height: 1rem;
		padding: 0 0.3rem;
		margin: 0;
		align-self: flex-start;
		font-size: 0.55rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		transform: translateY(-0.3rem);
	}

	.crowd-meter {
		display: flex;
		gap: 0.3rem;
		margin: 0.75rem 0;
	}

	.crowd-segment {
		flex: 1;
		height: 0.4rem;
		border-radius: 0.2rem;
		background: var(--ion-color-step-150, rgba(127, 127, 127, 0.25));
	}

	.crowd-card p {
		margin: 0;
		font-size: 0.9rem;
		color: var(--ion-color-medium);
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 1.5rem 0 2rem 0;
		padding: 2.5rem 1.5rem;
		border-radius: 1.25rem;
		background: var(--ion-color-light);
	}

	.empty-state-emoji {
		font-size: 4.5rem;
		line-height: 1;
		width: 6.5rem;
		height: 6.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: rgba(var(--ion-color-primary-rgb), 0.1);
		margin-bottom: 1.25rem;
	}

	.empty-state-message {
		margin: 0;
		text-align: center;
		color: var(--ion-color-medium);
		font-size: 0.95rem;
	}

	/* clears the floating reservations button at the end of the page */
	.page-body {
		margin-bottom: 5rem;
	}

	/* Strip and segment share the card's surface; only the selected tab is tinted. */
	.meal-tabs {
		padding: 0.2rem;
		padding-bottom: 0 !important;
		border-bottom: 1px solid var(--app-color-border);
	}

	.meal-tabs ion-segment {
		--background: transparent;
	}

	/* The selected tab is marked by a filled icon and a bold label in primary, not a fill */
	ion-segment-button {
		--color-checked: var(--ion-color-primary);
		--indicator-color: transparent;
		--indicator-box-shadow: none;
		min-height: 3rem;
		position: relative;
	}

	/* iOS hides the dividers beside the selected tab (its pill would cover them);
	   with no pill they would just go missing, so keep them all visible */
	ion-segment-button::before {
		opacity: 1;
	}

	/* :global because Ionic adds this class at runtime; Svelte would prune it otherwise */
	ion-segment-button:global(.segment-button-checked) ion-label {
		font-weight: 700;
	}

	ion-segment-button ion-icon {
		font-size: 1.15rem;
	}

	.now-dot {
		position: absolute;
		top: 0.4rem;
		right: 0.6rem;
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: var(--ion-color-success);
	}

	.today-badge {
		margin-inline-start: 0.5rem;
		font-size: 0.65rem;
		border-radius: 999px;
		--background: rgba(var(--ion-color-primary-rgb), 0.15);
		--color: var(--ion-color-primary);
	}

	.day-date {
		margin-left: 0.5rem;
		font-size: 0.75rem;
		font-weight: 400;
		color: var(--ion-color-medium);
	}

	h2 {
		color: var(--ion-color-medium);
		justify-self: center;
	}
	
	.meal-slide {
		/* padding: 1.25rem 1.5rem; */
		height: auto;
		box-sizing: border-box;
		width: 100%;
		margin: 0.7rem 0.7rem;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: stretch;
		border-radius: 12px;
	}

	/* Week days are cards on the grey page: the app's card surface, like the menu card above.
	   The host's background-color, since the theme forces ion-item's --background to transparent. */
	ion-accordion-group ion-item {
		background-color: var(--app-color-surface);
	}

	.formatted-menu-acc {
		padding: 1rem;
		background-color: var(--app-color-surface);
	}

	:global(.formatted-menu) {
		width: 100%;
		max-width: 100%;
		min-width: 0;
		box-sizing: border-box;
		overflow-x: auto;
		padding: 0.25rem 0.5rem 0.5rem 0.5rem;
		margin: 0;
	}

	/* The meal name is already shown by the ion-segment tabs, so the API's own
	   heading inside each swiper slide would just be a redundant repeat. */
	:global(.meal-slide .formatted-menu > h2:first-of-type) {
		display: none;
	}

	/* The weekly accordion shows all three meals concatenated, so its headings
	   stay visible but get a lighter accent instead of a full-width rule. */
	:global(.formatted-menu-acc h2) {
		border-bottom: none !important;
		padding-bottom: 0.3rem !important;
		margin-top: 1.4rem !important;
	}

	:global(.formatted-menu-acc h2:first-of-type) {
		margin-top: 0 !important;
	}
/* 
	:global(.formatted-menu-acc h2::after) {
		content: '';
		display: block;
		width: 2.5rem;
		height: 3px;
		border-radius: 2px;
		background: var(--ion-color-primary);
		margin: 0.4rem auto 0;
	} */

	/* Section labels ("FIRST DISH", "SALAD", ...) as pill badges. Targeted by
	   tag, not text, since the API returns the labels in whichever locale is active. */
	:global(.formatted-menu h3),
	:global(.formatted-menu-acc h3) {
		background: rgba(var(--ion-color-primary-rgb), 0.12) !important;
		color: var(--ion-color-primary) !important;
		border-radius: 0.6rem !important;
		padding: 0.35rem 0.75rem !important;
		display: flex !important;
		width: fit-content !important;
		margin: 1.1rem 0 0.6rem 0 !important;
		font-size: 0.78rem !important;
		letter-spacing: 0.03em;
	}

	/* Distribution-hours paragraphs, tagged client-side by markHoursParagraphs()
	   (the API sometimes splits the hours across more than one <p>, so this is
	   matched by content - "is it just a time range?" - not just by position). */
	:global(.formatted-menu p.menu-hours),
	:global(.formatted-menu-acc p.menu-hours) {
		background: rgba(var(--ion-color-medium-rgb), 0.15) !important;
		color: var(--ion-color-medium) !important;
		border-left: none;
		display: flex !important;
		width: fit-content !important;
		align-items: center;
		gap: 0.35rem;
		border-radius: 999px;
		padding: 0.3rem 0.75rem !important;
		font-style: normal !important;
		font-size: 0.78rem !important;
		margin: 0 0 0.6rem 0 !important;
	}

	:global(.formatted-menu p.menu-hours::before),
	:global(.formatted-menu-acc p.menu-hours::before) {
		content: '🕐';
		font-size: 0.85em;
	}

	/* "selection from" style notes (marked up with <em> by the API) become a small label. */
	:global(.formatted-menu p:has(em)),
	:global(.formatted-menu-acc p:has(em)) {
		background: transparent !important;
		border-left: none;
		padding: 0 0 0.2rem 0.1rem !important;
		margin: 0.6rem 0 0.2rem 0 !important;
		color: var(--ion-color-medium) !important;
		font-size: 0.75rem !important;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	:global(.formatted-menu p:has(em) em),
	:global(.formatted-menu-acc p:has(em) em) {
		font-style: normal;
	}

	:global(.meal-title) {
		font-size: 1.3rem;
		font-weight: bold;
		color: var(--ion-color-primary);
		text-align: center;
		margin-bottom: 1rem;
		padding-bottom: 0.5rem;
		border-bottom: 2px solid var(--ion-color-primary);
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}

	:global(.meal-title ion-icon) {
		font-size: 1.5rem;
	}

	:global(swiper-container) {
		width: 100%;
		margin: 0 auto;
		height: auto;
		min-width: 0;
		box-sizing: border-box;
	}

	:global(swiper-slide) {
		display: flex;
		align-items: stretch;
		justify-content: center;
		height: auto;
		width: 100% !important;
		min-width: 0;
		box-sizing: border-box;
	}

	:global(.swiper-pagination-bullet) {
		background: var(--ion-color-primary);
	}
</style>
