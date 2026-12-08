<script lang="ts">
	import { tick } from 'svelte';
	import { calendarOutline, closeOutline, checkmarkCircleOutline, timeOutline } from 'ionicons/icons';
	import { t, locale } from '$methods/i18n';
	import { arrivalTimes, bookingDays, campusTime, dayLabel, hourLabel, meals, serviceHours, type Meal } from './diningSchedule';
	import type { MenuDay } from '$services/scrapers/menu/scraper';

	export let clock: ReturnType<typeof campusTime>;
	export let published: Map<string, MenuDay>;
	export let closed: boolean;

	let dialog: HTMLDialogElement;
	let day = clock.day;
	let meal: Meal = 'breakfast';
	let chosen: number | null = null;
	let saved: { day: string; meal: Meal; time: number }[] = [];
	let notice = '';
	const prefix = 'dining-reservation-demo:';
	const key = (date: string, period: Meal) => prefix + date + ':' + period;

	$: dates = bookingDays(clock.day);
	$: if (!dates.includes(day)) select(clock.day, meal);
	$: hours = serviceHours(meal, published.get(day)?.[meal]);
	$: times = closed ? [] : arrivalTimes(day, hours, clock);
	$: upcoming = saved.filter((r) => r.day > clock.day || (r.day === clock.day && r.time > clock.minute));
	$: existing = upcoming.find((r) => r.day === day && r.meal === meal);
	$: summaryTime = chosen ?? existing?.time;
	$: fullDay = dayLabel(day, $locale, { weekday: 'long', month: 'long', day: 'numeric' });

	function readSaved() {
		try {
			const entries: typeof saved = [];
			for (const date of bookingDays(campusTime().day)) {
				for (const period of meals) {
					const value = localStorage.getItem(key(date, period));
					if (value !== null && /^\d{1,4}$/.test(value) && +value < 1440)
						entries.push({ day: date, meal: period, time: +value });
				}
			}
			saved = entries;
		} catch {
			notice = 'menu.storageError';
		}
	}

	function select(date: string, period: Meal) {
		day = date;
		meal = period;
		chosen = null;
		notice = '';
	}

	export function open(period: Meal) {
		select(campusTime().day, period);
		readSaved();
		dialog.showModal();
		dialog.scrollTop = 0;
	}

	async function jump(date: string, period: Meal) {
		select(date, period);
		await tick();
		dialog.querySelector<HTMLButtonElement>('.dates [aria-pressed="true"]')?.focus();
	}

	function save() {
		const now = campusTime();
		if (closed || chosen === null || !arrivalTimes(day, hours, now).includes(chosen)) {
			clock = now;
			chosen = null;
			notice = 'menu.pickAgain';
			return;
		}
		try {
			localStorage.setItem(key(day, meal), String(chosen));
			chosen = null;
			notice = 'menu.saved';
			readSaved();
		} catch {
			notice = 'menu.storageError';
		}
	}

	function cancel() {
		try {
			localStorage.removeItem(key(day, meal));
			chosen = null;
			notice = 'menu.cancelled';
			readSaved();
		} catch {
			notice = 'menu.storageError';
		}
	}
</script>

<svelte:window on:storage={(e) => { if (dialog?.open && (!e.key || e.key.startsWith(prefix))) readSaved(); }} />

<dialog bind:this={dialog} aria-labelledby="planner-title">
	<header>
		<div class="title-row">
			<ion-icon icon={calendarOutline} />
			<h2 id="planner-title">{$t('menu.planner')}</h2>
		</div>
		<button class="close" aria-label={$t('menu.close')} on:click={() => dialog.close()}><ion-icon icon={closeOutline} /></button>
	</header>
	<p class="demo">{$t('menu.demo')}</p>

	<fieldset>
		<legend>{$t('menu.date')} <span class="range">{dayLabel(dates[0], $locale, { month: 'short', day: 'numeric' })} – {dayLabel(dates[7], $locale, { month: 'short', day: 'numeric' })}</span></legend>
		<div class="dates">
			{#each dates as date, i}
				<button aria-pressed={day === date}
					aria-label={dayLabel(date, $locale, { dateStyle: 'full' })}
					on:click={() => select(date, meal)}>
					<small>{i === 0 ? $t('menu.today') : dayLabel(date, $locale, { weekday: 'short' })}</small>
					<strong>{Number(date.slice(-2))}</strong>
				</button>
			{/each}
		</div>
	</fieldset>

	<fieldset>
		<legend>{$t('menu.meal')}</legend>
		<div class="meals">
			{#each meals as period}
				<button aria-pressed={meal === period} on:click={() => select(day, period)}>{$t('menu.' + period)}</button>
			{/each}
		</div>
	</fieldset>

	<fieldset>
		<legend>{$t('menu.arrival')}</legend>
		{#if times.length}
			<div class="times">
				{#each times as time}
					<button aria-pressed={(chosen ?? existing?.time) === time} on:click={() => { chosen = time === existing?.time ? null : time; notice = ''; }}>{hourLabel(time)}</button>
				{/each}
			</div>
		{:else}
			<p class="muted">{closed ? $t('menu.closedForHolidays') : $t('menu.noTimes')}</p>
		{/if}
	</fieldset>

	<div class="summary">
		<ion-icon icon={existing && chosen === null ? checkmarkCircleOutline : timeOutline} />
		<div>
			<strong>{existing && chosen === null ? $t('menu.yourTime') : $t('menu.selection')}</strong>
			<span>{fullDay} · {$t('menu.' + meal)}{#if summaryTime != null} · {hourLabel(summaryTime)}{/if}</span>
		</div>
	</div>
	{#if existing && chosen === null}
		<button class="cancel" on:click={cancel}>{$t('menu.cancelBooking')}</button>
	{:else}
		<button class="confirm" disabled={chosen === null || !times.includes(chosen) || chosen === existing?.time} on:click={save}>
			{$t(existing ? 'menu.updateBooking' : 'menu.confirmBooking')}
		</button>
	{/if}
	<div class="notice" role="status">{notice ? $t(notice) : ''}</div>

	{#if upcoming.length}
		<section>
			<h3>{$t('menu.reservations')}</h3>
			{#each upcoming as r}
				<button class="booking" on:click={() => jump(r.day, r.meal)}>
					<span>{dayLabel(r.day, $locale, { weekday: 'short', day: 'numeric', month: 'short' })} · {$t('menu.' + r.meal)}</span>
					<strong>{hourLabel(r.time)}</strong>
				</button>
			{/each}
		</section>
	{/if}
</dialog>

<style>
	dialog {
		width: min(100% - 2rem, 30rem);
		max-height: 87vh;
		max-height: 87dvh;
		margin: auto;
		box-sizing: border-box;
		padding: 1.4rem;
		border: 1px solid var(--app-color-border);
		border-radius: 1.25rem;
		color: var(--ion-text-color, #202329);
		background: var(--app-color-surface);
		box-shadow: 0 1rem 4rem #0003;
		overscroll-behavior: contain;
	}
	dialog::backdrop { background: rgb(8 20 35 / 52%); }
	header, .title-row, .summary, .booking { display: flex; align-items: center; gap: .65rem; }
	header, .booking { justify-content: space-between; }
	h2, h3, p { margin: 0; }
	h2 { font-size: 1.25rem; font-weight: 700; }
	h3, legend { font-size: .96rem; font-weight: 650; }
	.title-row ion-icon, .summary ion-icon { flex-shrink: 0; color: var(--ion-color-primary-shade); font-size: 1.4rem; }
	button {
		color: inherit; background: var(--app-color-surface); border: 1px solid var(--app-color-border);
		border-radius: .65rem; min-height: 44px; font: inherit; cursor: pointer;
	}
	button:focus-visible { outline: 2px solid var(--ion-color-primary); outline-offset: 2px; }
	button[aria-pressed='true'] { background: var(--app-color-blue); border-color: var(--app-color-blue-dark); color: var(--app-color-blue-dark); font-weight: 650; }
	.close { display: grid; place-items: center; min-width: 44px; padding: 0; border: 0; background: var(--ion-color-light); border-radius: 50%; }
	.close ion-icon { font-size: 1.25rem; }
	.demo, .muted, .summary span, .notice { font-size: .86rem; line-height: 1.5; }
	.demo { margin: .45rem 0 1.25rem; }
	fieldset { margin: 0 0 1.15rem; padding: 0; border: 0; min-width: 0; }
	legend { margin-bottom: .5rem; padding: 0; }
	.range { margin-inline-start: .4rem; font-size: .78rem; font-weight: 400; }
	.dates { display: grid; grid-template-columns: repeat(4, 1fr); gap: .35rem; }
	.dates button { display: grid; justify-items: center; align-content: center; padding: .3rem; gap: .12rem; }
	.dates small { font-size: .7rem; }
	.dates strong { font-size: 1.05rem; }
	.meals, .times { display: flex; flex-wrap: wrap; gap: .35rem; }
	.meals button { flex: 1; padding-inline: .35rem; font-size: .87rem; }
	.times button { padding: .5rem .85rem; font-variant-numeric: tabular-nums; }
	.summary { border-top: 1px solid var(--app-color-border); padding: 1rem 0 .75rem; }
	.summary div { display: grid; gap: .15rem; }
	.confirm, .cancel { width: 100%; font-weight: 650; }
	.confirm { background: var(--app-color-blue-dark); color: var(--app-color-surface); border: 0; }
	.confirm:disabled { background: var(--ion-color-light); color: var(--ion-color-medium-shade); cursor: default; }
	.notice:not(:empty) { margin-top: .5rem; }
	section { margin-top: 1.25rem; }
	.booking { width: 100%; margin-top: .35rem; padding: .6rem .75rem; text-align: left; font-size: .86rem; }
	@media (max-width: 540px) {
		dialog { width: 100%; max-width: 100%; margin: auto 0 0; padding: 1.1rem 1rem max(1.1rem, env(safe-area-inset-bottom)); border-radius: 1.25rem 1.25rem 0 0; }
	}
</style>
