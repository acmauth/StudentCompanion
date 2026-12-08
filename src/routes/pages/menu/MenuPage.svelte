<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { register } from 'swiper/element/bundle';
	import type { SwiperContainer } from 'swiper/element';
	import * as allIonicIcons from 'ionicons/icons';
	import { getMenu, type MenuDay } from '$services/scrapers/menu/scraper';
	import ReservationPlanner from '$components/menu/ReservationPlanner.svelte';
	import { campusTime, dayLabel, hourLabel, meals, serviceHours, timeRange, type Meal } from '$components/menu/diningSchedule';
	import { locale, t } from '$methods/i18n';
	import appConfig from '$src/app.config';

	register();
	const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
	const mealIcons = [allIonicIcons.cafeOutline, allIonicIcons.restaurantOutline, allIonicIcons.moonOutline];
	let planner: ReservationPlanner;
	let swiper: SwiperContainer;
	let clock = campusTime();
	let pickedMeal: Meal | null = null;
	let reload = 0;

	function menuFeed(language: string, _day: string, _reload: number) {
		return getMenu(language);
	}

	// The feed embeds the published date in the first paragraph of each full menu.
	function prepareWeek(days: MenuDay[]) {
		return days.map((day) => {
			const doc = new DOMParser().parseFromString(day.full || '', 'text/html');
			const first = doc.body.firstElementChild;
			const match = first?.tagName === 'P' && first.textContent?.match(/(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4}|\d{2})\b/);
			if (match) first?.remove();
			const date = match ? [match[3].length === 2 ? '20' + match[3] : match[3], match[2].padStart(2, '0'), match[1].padStart(2, '0')].join('-') : '';
			return { date, day, full: formatDishes(doc.body.innerHTML) };
		});
	}

	function formatDishes(html: string) {
		const doc = new DOMParser().parseFromString(html, 'text/html');
		for (const p of doc.body.querySelectorAll('p')) {
			const match = p.textContent?.match(timeRange);
			if (match) {
				p.textContent = match[0];
				p.classList.add('menu-hours');
			}
		}
		return doc.body.innerHTML;
	}

	$: campusDay = clock.day;
	$: menu = menuFeed($locale, campusDay, reload);
	$: week = prepareWeek($menu.days ?? []);
	$: published = new Map(week.filter((entry) => entry.date).map((entry) => [entry.date, entry.day]));
	$: weekday = (new Date(clock.day + 'T12:00Z').getUTCDay() + 6) % 7;
	$: today = published.get(clock.day) ?? (!week[weekday]?.date ? week[weekday]?.day : undefined);
	$: dishes = meals.map((meal) => formatDishes(today?.[meal] || ''));
	$: schedule = meals.map((meal) => serviceHours(meal, today?.[meal]));
	$: servingIndex = schedule.findIndex(([start, end]) => clock.minute >= start && clock.minute < end);
	$: nextIndex = schedule.findIndex(([start]) => start > clock.minute);
	$: defaultIndex = servingIndex >= 0 ? servingIndex : nextIndex >= 0 ? nextIndex : 2;
	$: activeMeal = pickedMeal ?? meals[defaultIndex];
	$: closedForHolidays = $menu.clubOpen === false;
	$: serving = servingIndex >= 0 && !closedForHolidays;
	$: boundary = serving ? schedule[servingIndex][1] : schedule[nextIndex >= 0 ? nextIndex : 0][0];
	$: statusMessage = closedForHolidays ? $t('menu.closedForHolidays') :
		$t(serving ? 'menu.closesAt' : 'menu.opensAt', { time: hourLabel(boundary) });
	$: month = Number(clock.day.slice(5, 7));
	$: seasonalEmoji = month === 12 || month === 1 ? '🎄' : month >= 3 && month <= 5 ? '🐰' : '🏖️';

	function initSwiper(node: SwiperContainer) {
		Object.assign(node, { initialSlide: meals.indexOf(activeMeal), autoHeight: true, spaceBetween: 16, observer: true, observeSlideChildren: true });
		node.initialize();
		const onSwipe = () => {
			const selected = meals[node.swiper.activeIndex];
			if (selected && selected !== activeMeal) pickedMeal = selected;
		};
		node.addEventListener('swiperslidechange', onSwipe);
		return { destroy: () => node.removeEventListener('swiperslidechange', onSwipe) };
	}
	$: if (swiper?.swiper && swiper.swiper.activeIndex !== meals.indexOf(activeMeal)) swiper.swiper.slideTo(meals.indexOf(activeMeal));
	async function resizeSlides(node: SwiperContainer, _dishes: string[]) {
		await tick();
		if (node?.isConnected) node.swiper?.updateAutoHeight(0);
	}
	$: if (swiper) resizeSlides(swiper, dishes);

	const CROWD_COLORS = { quiet: 'success', moderate: 'warning', busy: 'orange', crowded: 'danger' } as const;
	type CrowdLevel = keyof typeof CROWD_COLORS;
	const CROWD_LEVELS = Object.keys(CROWD_COLORS) as CrowdLevel[];
	let crowdLevel: CrowdLevel | null = null;
	async function loadCrowd() {
		try {
			const response = await fetch(`${appConfig.crowd.apiBase}?place_code=dining-auth`);
			const level = response.ok ? (await response.json()).level : null;
			crowdLevel = CROWD_LEVELS.includes(level) ? level : null;
		} catch {
			crowdLevel = null;
		}
	}

	onMount(() => {
		const refreshClock = () => {
			const next = campusTime();
			if (next.day !== clock.day) pickedMeal = null;
			if (next.day !== clock.day || next.minute !== clock.minute) clock = next;
		};
		loadCrowd();
		const timer = window.setInterval(refreshClock, 15000);
		document.addEventListener('visibilitychange', refreshClock);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', refreshClock);
		};
	});
</script>

<ion-page>
	<ion-header mode="ios">
		<ion-toolbar mode="md">
			<ion-title>{$t('menu.title')}</ion-title>
			<button class="reserve" slot="end" on:click={() => planner.open(activeMeal)}>
				<ion-icon icon={allIonicIcons.calendarOutline} />{$t('menu.reserve')}
			</button>
		</ion-toolbar>
	</ion-header>
	{#if crowdLevel && !closedForHolidays && serving}
		<ion-popover class="crowd-popover" trigger="crowdness-chip">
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
	<ion-content>
		<main>
			<div class="live-row">
				<div class="live-state">
					<span class="live-label"><i class:serving></i>{$t($menu.status === 'ready' && !$menu.stale ? 'menu.liveNow' : 'menu.scheduled')}</span>
					<span>{statusMessage}</span>
				</div>
				{#if crowdLevel && serving}
					<button id="crowdness-chip" class="crowd-button" aria-label={$t('crowd.' + crowdLevel + '.label')}>
						<ion-icon icon={allIonicIcons.peopleOutline} />{$t('crowd.' + crowdLevel + '.label')}
					</button>
				{/if}
			</div>
			<section aria-labelledby="today-heading">
				<div class="section-title">
					<h1 id="today-heading">{$t('menu.todaysMenu')}</h1>
					<span>{dayLabel(clock.day, $locale, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
				</div>
				{#if $menu.stale}
					<p class="cached"><ion-icon icon={allIonicIcons.cloudOfflineOutline} />{$t('menu.showingCachedData')}</p>
				{/if}
				<ion-card class="today-card">
					{#if closedForHolidays}
						<div class="empty"><span aria-hidden="true">{seasonalEmoji}</span><p>{statusMessage}</p></div>
					{:else}
						<div class="meal-tabs" role="group" aria-labelledby="today-heading">
							{#each meals as meal, i}
								<button class:active={activeMeal === meal} aria-pressed={activeMeal === meal} on:click={() => pickedMeal = meal}>
									<ion-icon icon={mealIcons[i]} />{$t('menu.' + meal)}
									{#if servingIndex === i}<i class="serving" aria-label={$t('menu.now')}></i>{/if}
								</button>
							{/each}
						</div>
						{#if $menu.status === 'loading'}
							<div class="placeholder" aria-label={$t('menu.loading')} aria-busy="true">
								<ion-skeleton-text animated style="width: 36%"/><ion-skeleton-text animated style="width: 80%"/>
							</div>
						{:else if $menu.status === 'error'}
							<div class="placeholder"><p>{$t('menu.feedError')}</p><button class="retry" on:click={() => reload++}>{$t('settings.retry')}</button></div>
						{:else}
							<swiper-container init="false" bind:this={swiper} use:initSwiper>
								{#each meals as _, i}
									<swiper-slide aria-hidden={activeMeal !== meals[i]}>
										<div class="meal-slide">
											{#if dishes[i]}<div class="formatted-menu">{@html dishes[i]}</div>
											{:else}<p>{$t('menu.unpublished')}</p>{/if}
										</div>
									</swiper-slide>
								{/each}
							</swiper-container>
						{/if}
					{/if}
				</ion-card>
			</section>
			{#if week.length}
				<section aria-labelledby="week-heading">
					<div class="section-title"><h2 id="week-heading">{$t('menu.week')}</h2><ion-icon icon={allIonicIcons.calendarOutline} /></div>
					<ion-accordion-group expand="inset">
						{#each weekDays as day, i}
							<ion-accordion value={day}>
								<ion-item slot="header">
									<ion-label>{$t('menu.' + day)}</ion-label>
									{#if week[i]?.date === clock.day}<span class="today-badge">{$t('menu.today')}</span>{/if}
									{#if week[i]?.date}<span class="day-date">{dayLabel(week[i].date, $locale, { day: 'numeric', month: 'short' })}</span>{/if}
								</ion-item>
								<div class="formatted-menu-acc" slot="content">
									{#if week[i]?.full}{@html week[i].full}{:else}{$t('menu.unpublished')}{/if}
								</div>
							</ion-accordion>
						{/each}
					</ion-accordion-group>
				</section>
			{/if}
		</main>
	</ion-content>
	<ReservationPlanner bind:this={planner} {clock} {published} closed={closedForHolidays} />
</ion-page>

<style>
	ion-toolbar {
		--padding-start: var(--app-page-gutter); --padding-end: var(--app-page-gutter);
		--min-height: 3.75rem;
	}
	ion-title { padding-inline: 0; font-size: 1.15rem; font-weight: 650; }
	button { font: inherit; cursor: pointer; }
	button:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: -2px; }
	.reserve, .crowd-button, .live-label, .live-row, .live-state, .cached, .section-title, .meal-tabs button {
		display: flex; align-items: center;
	}
	.reserve {
		gap: .4rem; min-height: 44px; margin-block: .3rem; padding: 0 .85rem;
		border-radius: .8rem; color: var(--app-color-blue-dark); background: var(--app-color-blue);
		font-size: .88rem; font-weight: 650;
	}
	.reserve ion-icon, .crowd-button ion-icon { font-size: 1.1rem; }
	main { max-width: 46rem; margin: auto; padding: .85rem var(--app-page-gutter) 5rem; }
	.live-row { justify-content: space-between; gap: .5rem; flex-wrap: wrap; padding-bottom: .85rem; border-bottom: 1px solid var(--app-color-border); }
	.live-state { flex-wrap: wrap; gap: .4rem .8rem; font-size: .83rem; }
	.live-label { gap: .4rem; font-weight: 700; }
	i { width: .45rem; height: .45rem; border-radius: 50%; display: inline-block; background: var(--ion-color-medium); }
	i.serving { background: var(--app-color-green-dark); }
	.crowd-button, .retry { color: var(--app-color-blue-dark); background: var(--app-color-blue); border-radius: .7rem; padding: .5rem .7rem; min-height: 44px; gap: .35rem; }
	.section-title { justify-content: space-between; flex-wrap: wrap; gap: .4rem; margin: 1.4rem 0 .75rem; }
	h1, h2 { margin: 0; font-weight: 700; line-height: 1.2; }
	h1 { font-size: clamp(1.45rem, 4vw, 1.85rem); }
	h2 { font-size: 1.17rem; }
	.section-title span, .day-date { font-size: .82rem; }
	.section-title ion-icon { color: var(--app-color-primary-dark); font-size: 1.25rem; }
	ion-card.today-card, ion-accordion-group { margin: 0; }
	ion-card.today-card { color: var(--ion-text-color, #222); }
	.meal-tabs { display: flex; padding: .4rem; gap: .25rem; border-bottom: 1px solid var(--app-color-border); }
	.meal-tabs button { flex: 1; justify-content: center; flex-wrap: wrap; gap: .3rem; min-height: 44px; padding: .4rem .15rem; background: transparent; color: inherit; border-radius: .7rem; font-size: .88rem; }
	.meal-tabs button.active { background: var(--app-color-blue); color: var(--app-color-blue-dark); font-weight: 700; }
	.meal-tabs ion-icon { font-size: 1.1rem; }
	.meal-slide, .placeholder, .formatted-menu-acc { padding: 1rem 1.1rem; }
	.meal-slide { min-width: 0; overflow-wrap: anywhere; }
	.placeholder ion-skeleton-text { height: .9rem; margin-block: .7rem; }
	.cached { gap: .4rem; margin: 0 0 .6rem; font-size: .85rem; }
	.empty { text-align: center; padding: 1.5rem; }
	.empty span { font-size: 3rem; }
	.today-badge { margin: 0 .6rem; padding: .2rem .5rem; border-radius: 1rem; background: var(--app-color-blue); color: var(--app-color-blue-dark); font-size: .72rem; }
	ion-accordion-group { overflow: hidden; border: 1px solid var(--app-color-border); border-radius: 1rem; }
	ion-accordion-group ion-accordion { margin: 0; box-shadow: none; }
	ion-accordion, .formatted-menu-acc { background: var(--app-color-surface); }
	.formatted-menu-acc { border-top: 1px solid var(--app-color-border); }
	swiper-container { width: 100%; }
	.meal-slide :global(ul), .formatted-menu-acc :global(ul) { padding-inline-start: 1.25rem; }
	.meal-slide :global(li), .formatted-menu-acc :global(li) { margin-block: .35rem; line-height: 1.5; }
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

	/* The meal name is already shown by the meal tabs, so the API's own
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

	/* Section labels ("FIRST DISH", "SALAD", ...) as pill badges. Targeted by
	   tag, not text, since the API returns the labels in whichever locale is active. */
	:global(.formatted-menu h3),
	:global(.formatted-menu-acc h3) {
		background: rgba(var(--ion-color-primary-rgb), 0.12) !important;
		color: var(--app-color-blue-dark) !important;
		border-radius: 0.6rem !important;
		padding: 0.35rem 0.75rem !important;
		display: flex !important;
		width: fit-content !important;
		margin: 1.1rem 0 0.6rem 0 !important;
		font-size: 0.78rem !important;
		letter-spacing: 0.03em;
	}

	/* Distribution-hours paragraphs, tagged client-side by formatDishes()
	   (the API sometimes splits the hours across more than one <p>, so this is
	   matched by content - "is it just a time range?" - not just by position). */
	:global(.formatted-menu p.menu-hours),
	:global(.formatted-menu-acc p.menu-hours) {
		background: rgba(var(--ion-color-medium-rgb), 0.15) !important;
		color: var(--ion-text-color, #333) !important;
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
		color: var(--ion-text-color, #333) !important;
		font-size: 0.75rem !important;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	:global(.formatted-menu p:has(em) em),
	:global(.formatted-menu-acc p:has(em) em) {
		font-style: normal;
	}

</style>
