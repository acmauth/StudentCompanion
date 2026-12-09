<!--
    Booking sheet: pick a day (next 7), a meal and a one-hour slot.
    Picking a day + meal that is already booked turns it into the change/cancel form.
-->
<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import {
		cafe,
		cafeOutline,
		checkmarkCircle,
		lockClosedOutline,
		moon,
		moonOutline,
		restaurant,
		restaurantOutline
	} from 'ionicons/icons';
	import BottomSheet from '$common/BottomSheet.svelte';
	import { t } from '$methods/i18n';
	import { removeDiacritics } from '$methods/format/removeDiacritics';
	import { changeReservation, clock, reservations, reserve } from '$services/reservations/reservationStore';
	import { firstOpenMeal, isReservable, isSlotOpen, MEALS, mealSlots, sameSlot, windowDays } from '$services/reservations/schedule';
	import type { Meal, Reservation, Slot } from '$services/reservations/types';
	import { confirmAndCancel, showReservationError, showToast, slotLabel, weekdayShort } from './reservationUi';

	export let isOpen = false;
	/** Day + meal to open on (e.g. when changing a reservation); otherwise the next open meal. */
	export let preset: { date: string; meal: Meal } | null = null;
	/** Meal to suggest when there is no preset (the tab the student is looking at). */
	export let preferredMeal: Meal = 'lunch';

	const dispatch = createEventDispatcher<{ done: Reservation }>();
	const mealIcons: Record<Meal, string> = { breakfast: cafeOutline, lunch: restaurantOutline, dinner: moonOutline };
	// Filled variants mark the selected meal
	const mealIconsActive: Record<Meal, string> = { breakfast: cafe, lunch: restaurant, dinner: moon };

	let date = '';
	let meal: Meal = preferredMeal;
	let selected: Slot | null = null;
	let busy = false;

	function init() {
		const now = new Date();
		const [today, tomorrow] = windowDays(now);
		if (preset) {
			date = preset.date;
			meal = preset.meal;
		} else {
			const todaysMeal = firstOpenMeal(today, now, preferredMeal);
			date = todaysMeal ? today : tomorrow;
			meal = todaysMeal ?? preferredMeal;
		}
		selected = null;
	}

	function pickDay(day: string) {
		date = day;
		selected = null;
	}

	function pickMeal(value: unknown) {
		if (typeof value !== 'string' || !MEALS.includes(value as Meal)) return;
		meal = value as Meal;
		selected = null;
	}

	$: days = windowDays($clock);
	$: bookedDays = new Set($reservations.map((r) => r.date));
	$: existing = $reservations.find((r) => r.date === date && r.meal === meal) ?? null;
	$: locked = existing !== null && !isSlotOpen(existing.date, existing.slot, $clock);
	$: walkIn = !isReservable(meal);
	$: slots = walkIn ? [] : mealSlots(meal);
	$: anyOpen = slots.some((s) => isSlotOpen(date, s, $clock));
	$: canSubmit =
		!busy && !locked && selected !== null && isSlotOpen(date, selected, $clock) && !(existing && sameSlot(existing.slot, selected));
	$: submitLabel = !selected
		? $t('reservations.pickTime')
		: $t(existing ? 'reservations.confirmChange' : 'reservations.confirm', { time: slotLabel(selected) });

	async function submit() {
		if (!canSubmit || !selected) return;
		busy = true;
		const request = { date, meal, slot: selected };
		// Read before the request: once it succeeds, `existing` reactively becomes the new booking
		const changing = existing;
		try {
			const result = changing ? await changeReservation(changing.id, request) : await reserve(request);
			await showToast($t(changing ? 'reservations.changed' : 'reservations.reserved'));
			isOpen = false;
			dispatch('done', result);
		} catch (error) {
			await showReservationError(error);
		} finally {
			busy = false;
		}
	}

	async function cancelExisting() {
		if (!existing) return;
		busy = true;
		await confirmAndCancel(existing);
		busy = false;
		selected = null;
	}
</script>

<BottomSheet
	bind:isOpen
	title={$t('reservations.title')}
	autoHeight
	on:ionModalWillPresent={init}
	on:ionModalDidDismiss
>
	<!-- Labels are uppercased by CSS; Greek capitals take no accents -->
	<p class="label">{removeDiacritics($t('reservations.day'))}</p>
	<div class="days">
		{#each days as day, i (day)}
			<button class="day" class:selected={day === date} on:click={() => pickDay(day)}>
				<span class="day-name">{i === 0 ? $t('menu.today') : weekdayShort(day)}</span>
				<span class="day-num">{Number(day.slice(8))}</span>
				<span class="day-dot" class:visible={bookedDays.has(day)}></span>
			</button>
		{/each}
	</div>

	<ion-segment value={meal} mode="ios" on:ionChange={(e) => pickMeal(e.detail.value)}>
		{#each MEALS as m (m)}
			<ion-segment-button style="padding:0.3rem;" value={m}>
				<ion-icon icon={meal === m ? mealIconsActive[m] : mealIcons[m]}></ion-icon>
				<ion-label>{$t(`menu.${m}`)}</ion-label>
			</ion-segment-button>
		{/each}
	</ion-segment>

	<p class="label">{removeDiacritics($t('reservations.time'))}</p>
	{#if walkIn}
		<p class="hint">{$t('reservations.walkIn')}</p>
	{:else if !anyOpen && !existing}
		<p class="hint">{$t('reservations.noSlots')}</p>
	{:else}
		<div class="slots">
			{#each slots as slot (slot.start)}
				{@const isBooked = existing !== null && sameSlot(existing.slot, slot)}
				<button
					class="slot"
					class:selected={selected && sameSlot(selected, slot)}
					class:booked={isBooked}
					disabled={locked || busy || !isSlotOpen(date, slot, $clock)}
					on:click={() => (selected = slot)}
				>
					{#if isBooked}<ion-icon icon={checkmarkCircle}></ion-icon>{/if}
					{slotLabel(slot)}
				</button>
			{/each}
		</div>
	{/if}

	{#if existing}
		<p class="hint">
			{#if locked}
				<ion-icon icon={lockClosedOutline}></ion-icon>
				{$t('reservations.locked')}
			{:else}
				{$t('reservations.booked', { time: slotLabel(existing.slot) })}
			{/if}
		</p>
	{/if}

	<!-- ion-button renders a native <button>, so it is keyboard-accessible -->
	{#if !walkIn && !locked && (anyOpen || existing)}
		<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
		<ion-button expand="block" mode="ios" class="submit" disabled={!canSubmit} on:click={submit}>
			{#if busy}<ion-spinner name="crescent"></ion-spinner>{:else}{submitLabel}{/if}
		</ion-button>
	{/if}

	{#if existing && !locked}
		<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
		<ion-button expand="block" mode="ios" fill="clear" color="danger" disabled={busy} on:click={cancelExisting}>
			{$t('reservations.cancel')}
		</ion-button>
	{/if}
</BottomSheet>

<style>
	.label {
		margin: 0.75rem 0 0.5rem;
		font-size: 0.8rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--ion-color-medium);
	}

	.days {
		display: flex;
		gap: 0.4rem;
		overflow-x: auto;
		scrollbar-width: none;
		margin-bottom: 1rem;
		padding-bottom: 0.1rem;
		margin-inline: calc(-1 * var(--app-page-gutter));
		padding-inline: var(--app-page-gutter);
	}

	.days::-webkit-scrollbar {
		display: none;
	}

	button {
		font: inherit;
		color: inherit;
		border: none;
		cursor: pointer;
	}

	.day {
		flex: 1 0 3.3rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
		padding: 0.5rem 0.25rem 0.35rem;
		border-radius: 0.9rem;
		/* cards: the app's surface on the grey sheet, like ion-card */
		background: var(--app-color-surface);
		border: 1px solid var(--app-color-border);
	}

	.day-name {
		font-size: 0.7rem;
		color: var(--ion-color-medium);
		white-space: nowrap;
	}

	.day-num {
		font-size: 1.1rem;
		font-weight: 600;
	}

	.day-dot {
		width: 0.3rem;
		height: 0.3rem;
		border-radius: 50%;
		background: transparent;
	}

	.day-dot.visible {
		background: var(--ion-color-primary);
	}

	.day.selected {
		border-color: var(--ion-color-primary);
		background: var(--ion-color-primary);
		color: var(--ion-color-primary-contrast);
	}

	.day.selected .day-name {
		color: inherit;
		opacity: 0.85;
	}

	.day.selected .day-dot.visible {
		background: var(--ion-color-primary-contrast);
	}

	ion-segment {
		--background: var(--app-color-surface);
		border: 1px solid var(--app-color-border);
	}

	/* The selected meal is marked by a filled icon and a bold label in primary, not a fill */
	ion-segment-button {
		--color-checked: var(--ion-color-primary);
		--indicator-color: transparent;
		--indicator-box-shadow: none;
		min-height: 3rem;
	}

	/* iOS hides the dividers beside the selected meal (its pill would cover them);
	   with no pill they would just go missing, so keep them all visible */
	ion-segment-button::before {
		opacity: 1;
	}

	/* :global because Ionic adds this class at runtime; Svelte would prune it otherwise */
	ion-segment-button:global(.segment-button-checked) ion-label {
		font-weight: 700;
	}

	.slots {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 0.5rem;
	}

	.slot {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		padding: 0.8rem 0.5rem;
		border-radius: 0.8rem;
		background: var(--app-color-surface);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		border: 1px solid var(--app-color-border);
	}

	.slot:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.slot.booked {
		color: var(--ion-color-primary);
		background: rgba(var(--ion-color-primary-rgb), 0.12);
	}

	.slot.selected {
		border-color: var(--ion-color-primary);
		/* 2px ring without changing the box size */
		box-shadow: 0 0 0 1px var(--ion-color-primary);
	}

	.hint {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		margin: 0.9rem 0 0;
		font-size: 0.85rem;
		text-align: center;
		color: var(--ion-color-medium);
	}

	.submit {
		margin-top: 1.25rem;
	}
</style>
