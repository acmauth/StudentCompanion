<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { register } from 'swiper/element/bundle';
	import * as allIonicIcons from 'ionicons/icons';
	import { getMenu, type MenuDay } from '$services/scrapers/menu/scraper';
	import MenuSkeleton from '$components/menu/MenuSkeleton.svelte';
	import MealReservations from '$components/menu/reservations/MealReservations.svelte';
	import MealReservationBar from '$components/menu/reservations/MealReservationBar.svelte';
	import { dayHeading } from '$components/menu/reservations/reservationUi';
	import { clock } from '$services/reservations/reservationStore';
	import { dateKey, windowDays } from '$services/reservations/schedule';
	import type { Meal, Reservation } from '$services/reservations/types';
	import { locale, t } from '$methods/i18n';
	import appConfig from '$src/app.config';

	register();

	// Meal tabs shown above the swiper (index order matches the swiper slide order)
	const mealTabs: Meal[] = ['breakfast', 'lunch', 'dinner'];
	const mealIcons = [allIonicIcons.cafeOutline, allIonicIcons.restaurantOutline, allIonicIcons.moonOutline];
	// Filled variants mark the selected tab
	const mealIconsActive = [allIonicIcons.cafe, allIonicIcons.restaurant, allIonicIcons.moon];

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

	// The "full" day HTML leads with its own date line (e.g. "📅 29/06/2026"):
	// it tells which calendar day each entry of the week belongs to.
	const DATE_RE = /\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/;

	function leadingDate(html: string): string | null {
		if (!html || typeof DOMParser === 'undefined') return null;
		try {
			const first = new DOMParser().parseFromString(html, 'text/html').body.firstElementChild;
			return first?.tagName === 'P' ? ((first.textContent || '').match(DATE_RE)?.[0] ?? null) : null;
		} catch {
			return null;
		}
	}

	/** "dd/mm/yyyy" (or with . / - and a 2-digit year) to a local "YYYY-MM-DD" key. */
	function parseMenuDate(raw: string | null): string | null {
		if (!raw) return null;
		const [d, m, y] = raw.split(/[\/.\-]/).map(Number);
		const parsed = new Date(y < 100 ? 2000 + y : y, m - 1, d);
		return parsed.getDate() === d && parsed.getMonth() === m - 1 ? dateKey(parsed) : null;
	}

	const date = new Date();
	const todayKey = dateKey(date);
	const addDays = (n: number) => dateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + n));
	// Monday=0 ... Sunday=6, the order of the API's days
	const todayIndex = (date.getDay() + 6) % 7;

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

	// Meal shown first, and whether it is being served right now.
	// Open hours: 08:30-10:30 breakfast, 12:30-16:30 lunch, 18:00-21:00 dinner;
	// between meals the next one is shown, after dinner it stays until midnight.
	const totalMinutes = date.getHours() * 60 + date.getMinutes();
	let defaultSlideIndex: number;
	let tempClosed: boolean;
	if (totalMinutes < 630) {
		defaultSlideIndex = 0;
		tempClosed = totalMinutes < 510;
	} else if (totalMinutes < 990) {
		defaultSlideIndex = 1;
		tempClosed = totalMinutes < 750;
	} else {
		defaultSlideIndex = 2;
		tempClosed = totalMinutes < 1080 || totalMinutes >= 1260;
	}
	let activeMealKey: Meal = mealTabs[defaultSlideIndex];

	$: menu = getMenu($locale);

	// Days currently rendered; the cached copy is replaced when the fresh one arrives
	let appliedDays: MenuDay[] | null = null;
	let menuByDate = new Map<string, Record<Meal, string>>();
	$: if ($menu.days && $menu.days !== appliedDays) applyMenu($menu.days);

	function applyMenu(days: MenuDay[]) {
		const map = new Map<string, Record<Meal, string>>();
		days.forEach((day, i) => {
			// Trust the day's own date; without one, assume the current Monday-Sunday week
			const key = parseMenuDate(leadingDate(day.full)) ?? addDays(i - todayIndex);
			map.set(key, {
				breakfast: markHoursParagraphs(day.breakfast || ''),
				lunch: markHoursParagraphs(day.lunch || ''),
				dinner: markHoursParagraphs(day.dinner || '')
			});
		});
		menuByDate = map;
		appliedDays = days;
	}

	// Navigable days: the published menu's week plus the booking window, as one unbroken
	// range. Menu dates far from today (e.g. an old cached week) are left out.
	$: navDays = buildNavDays([...menuByDate.keys()]);

	function buildNavDays(menuKeys: string[]): string[] {
		const [min, max] = [addDays(-7), addDays(13)];
		const keys = [...menuKeys.filter((k) => k >= min && k <= max), ...windowDays(date)].sort();
		const first = keys[0];
		const last = keys[keys.length - 1];
		const days: string[] = [];
		for (let i = 0; ; i++) {
			const [y, m, d] = first.split('-').map(Number);
			const key = dateKey(new Date(y, m - 1, d + i));
			if (key > last) break;
			days.push(key);
		}
		return days;
	}

	let selectedDate = todayKey;
	$: navIndex = navDays.indexOf(selectedDate);
	$: dayMeals = menuByDate.get(selectedDate) ?? null;
	$: isToday = selectedDate === todayKey;

	let heading = { title: '', subtitle: '' };
	$: {
		$locale; // re-run when the language changes
		heading = dayHeading(selectedDate, $clock);
	}

	function shiftDay(step: number) {
		const next = navDays[navIndex + step];
		if (next) selectedDate = next;
	}

	// Switch the swiper to the tapped meal tab
	function selectMeal(key: unknown) {
		const idx = mealTabs.indexOf(key as Meal);
		if (idx < 0) return;
		activeMealKey = mealTabs[idx];
		swiperEl?.swiper?.slideTo(idx);
	}

	// After booking, bring the booked day + meal into view so its pass shows in the card
	function showReservation(r: Reservation) {
		if (navDays.includes(r.date)) selectedDate = r.date;
		selectMeal(r.meal);
	}

	let reservationsUi: MealReservations;

	// --- Swiper: one instance for the whole page, its slides re-filled on every day change ---
	let swiperEl: any = null;
	let swiperReady = false;
	$: if (!swiperEl) swiperReady = false;
	$: if (swiperEl && !swiperReady) initSwiper(swiperEl);

	function initSwiper(el: any) {
		swiperReady = true;
		Object.assign(el, {
			pagination: { clickable: true },
			spaceBetween: 20,
			initialSlide: mealTabs.indexOf(activeMealKey),
			autoHeight: true // Enable auto-height to adjust to content
		});
		el.initialize();
		// Keep the meal segment control in sync when the user swipes manually
		el.addEventListener('swiperslidechange', (e: any) => {
			const idx = e.detail?.[0]?.activeIndex;
			if (typeof idx === 'number' && mealTabs[idx]) activeMealKey = mealTabs[idx];
		});
	}

	// New day or fresh data: same slides, new content, so the height has to follow
	$: if (swiperReady) refreshSwiper(dayMeals);

	async function refreshSwiper(_content: unknown) {
		await tick();
		swiperEl?.swiper?.update();
		swiperEl?.swiper?.updateAutoHeight(200);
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

	$: closedForHolidays = $menu.clubOpen === false;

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
		<div class="page-body">
			{#if $menu.status === 'loading'}
				<MenuSkeleton />
			{:else if $menu.status === 'error'}
				<p>{$menu.error}</p>
			{:else if closedForHolidays}
				<div class="empty-state">
					<div class="empty-state-emoji">{seasonalEmoji}</div>
					<!-- The header chip only says "closed", so say why here -->
					<p class="empty-state-message">{$t('menu.closedForHolidays')}</p>
				</div>
			{:else}
				<ion-card>
					<!-- Day picker: arrows step through the days; the title jumps back to today -->
					<div class="day-nav">
						<button
							class="nav-arrow"
							disabled={navIndex <= 0}
							aria-label={$t('menu.previousDay')}
							on:click={() => shiftDay(-1)}
						>
							<ion-icon icon={allIonicIcons.chevronBack}></ion-icon>
						</button>
						<button
							class="day-title"
							class:away={!isToday}
							aria-label={isToday ? heading.subtitle : $t('menu.today')}
							on:click={() => (selectedDate = todayKey)}
						>
							<span class="title">{heading.title}</span>
							<span class="subtitle">{heading.subtitle}</span>
						</button>
						<button
							class="nav-arrow"
							disabled={navIndex >= navDays.length - 1}
							aria-label={$t('menu.nextDay')}
							on:click={() => shiftDay(1)}
						>
							<ion-icon icon={allIonicIcons.chevronForward}></ion-icon>
						</button>
					</div>

					<div class="meal-tabs">
						<ion-segment value={activeMealKey} mode="ios" on:ionChange={(e) => selectMeal(e.detail.value)}>
							{#each mealTabs as tabKey, i}
								<ion-segment-button value={tabKey}>
									<ion-icon icon={activeMealKey === tabKey ? mealIconsActive[i] : mealIcons[i]} />
									<ion-label>{$t(`menu.${tabKey}`)}</ion-label>
									{#if isToday && i === defaultSlideIndex && !tempClosed}
										<span class="now-dot" aria-label={$t('menu.now')} />
									{/if}
								</ion-segment-button>
							{/each}
						</ion-segment>
					</div>

					<!-- Reserve button, or this meal's pass (QR) if already booked -->
					<MealReservationBar
						date={selectedDate}
						meal={activeMealKey}
						canReserve={!closedForHolidays}
						on:book={(e) => reservationsUi?.openBooking(e.detail)}
						on:open={(e) => reservationsUi?.openPass(e.detail)}
					/>

					<ion-card-content class="swiper-card-content">
						<swiper-container
							bind:this={swiperEl}
							init="false"
							pagination="true"
							pagination-clickable="true"
							space-between="20"
						>
							{#each mealTabs as meal (meal)}
								<swiper-slide>
									<div class="meal-slide">
										{#if dayMeals?.[meal]}
											<div class="formatted-menu">{@html dayMeals[meal]}</div>
										{:else}
											<p class="no-menu">{$t('menu.notAvailable')}</p>
										{/if}
									</div>
								</swiper-slide>
							{/each}
						</swiper-container>
					</ion-card-content>
				</ion-card>
			{/if}

			<!-- Outside the menu states, so passes stay reachable while the menu loads, fails or is closed -->
			<MealReservations
				bind:this={reservationsUi}
				canReserve={!closedForHolidays}
				preferredMeal={activeMealKey}
				on:booked={(e) => showReservation(e.detail)}
			/>
		</div>
	</ion-content>
</ion-page>

<style>
	/* Children align to the page gutter; none add their own inset. */
	ion-content {
		--padding-start: var(--app-page-gutter);
		--padding-end: var(--app-page-gutter);
	}

	ion-content :global(ion-card) {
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
		margin: 1.5rem 0 0 0;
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

	/* The content runs under the tab bar, so keep the end clear of it (same as the calendar).
	   Padding, not margin: a trailing margin does not always extend the scroll area. */
	.page-body {
		padding-bottom: calc(var(--app-footer-height, 56px) + env(safe-area-inset-bottom, 0px) + 1.5rem);
	}

	/* Day picker: prev / day title / next */
	.day-nav {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.5rem 0.4rem 0.25rem;
	}

	.day-nav button {
		font: inherit;
		color: inherit;
		border: none;
		background: transparent;
		cursor: pointer;
	}

	.nav-arrow {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		font-size: 1.35rem;
		color: var(--ion-color-primary) !important;
		transition: background 0.15s ease;
	}

	.nav-arrow:active:not(:disabled) {
		background: rgba(var(--ion-color-primary-rgb), 0.12);
	}

	.nav-arrow:disabled {
		color: var(--ion-color-medium) !important;
		opacity: 0.35;
		cursor: default;
	}

	.day-title {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.05rem;
		padding: 0.2rem;
		border-radius: 0.75rem;
	}

	.day-title .title {
		font-size: 1.1rem;
		font-weight: 700;
	}

	.day-title .subtitle {
		font-size: 0.8rem;
		color: var(--ion-color-medium);
	}

	/* Off today, the title reads as a link back to it */
	.day-title.away:active {
		background: rgba(var(--ion-color-primary-rgb), 0.08);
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

	.meal-slide {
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

	.no-menu {
		margin: 1.5rem 0 2.25rem;
		text-align: center;
		font-size: 0.9rem;
		color: var(--ion-color-medium);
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

	/* Section labels ("FIRST DISH", "SALAD", ...) as pill badges. Targeted by
	   tag, not text, since the API returns the labels in whichever locale is active. */
	:global(.formatted-menu h3) {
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
	:global(.formatted-menu p.menu-hours) {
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

	:global(.formatted-menu p.menu-hours::before) {
		content: '🕐';
		font-size: 0.85em;
	}

	/* "selection from" style notes (marked up with <em> by the API) become a small label. */
	:global(.formatted-menu p:has(em)) {
		background: transparent !important;
		border-left: none;
		padding: 0 0 0.2rem 0.1rem !important;
		margin: 0.6rem 0 0.2rem 0 !important;
		color: var(--ion-color-medium) !important;
		font-size: 0.75rem !important;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	:global(.formatted-menu p:has(em) em) {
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
