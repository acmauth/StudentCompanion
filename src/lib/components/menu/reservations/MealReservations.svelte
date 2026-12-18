<!--
    "My reservations" section under the menu card: every upcoming reservation at a glance,
    tap one to open its pass (QR, change, cancel). Also owns the booking and pass sheets,
    so the menu card's reservation bar opens them through `openBooking` / `openPass`.
-->
<script lang="ts">
	import { onMount, tick, createEventDispatcher } from 'svelte';
	import { add, cafeOutline, chevronForward, moonOutline, restaurantOutline } from 'ionicons/icons';
	import { t } from '$methods/i18n';
	import { clock, syncReservations, upcomingReservations } from '$services/reservations/reservationStore';
	import { isActive } from '$services/reservations/schedule';
	import type { Meal, Reservation } from '$services/reservations/types';
	import ReservationPass from './ReservationPass.svelte';
	import ReservationSheet from './ReservationSheet.svelte';
	import { dayLabel, slotLabel } from './reservationUi';

	/** False while the restaurant is closed (holidays): existing passes stay reachable. */
	export let canReserve = true;
	/** Meal suggested when booking without a preset (the tab being viewed). */
	export let preferredMeal: Meal = 'lunch';

	const dispatch = createEventDispatcher<{ booked: Reservation }>();
	const mealIcons: Record<Meal, string> = { breakfast: cafeOutline, lunch: restaurantOutline, dinner: moonOutline };

	let sheetOpen = false;
	let sheetPreset: { date: string; meal: Meal } | null = null;
	let passOpen = false;
	let passIndex = 0;

	onMount(syncReservations);

	$: list = $upcomingReservations;

	export function openPass(reservation: Reservation) {
		passIndex = Math.max(
			list.findIndex((r) => r.id === reservation.id),
			0
		);
		passOpen = true;
	}

	export function openBooking(preset: { date: string; meal: Meal } | null = null) {
		sheetPreset = preset;
		sheetOpen = true;
	}

	// Leaving the passes for the booking sheet: close one before opening the other
	async function switchToBooking(preset: { date: string; meal: Meal } | null) {
		passOpen = false;
		await tick();
		openBooking(preset);
	}
</script>

{#if list.length > 0 || canReserve}
	<section class="my-reservations">
		<div class="head">
			<h2>{$t('reservations.myPasses')}</h2>
			{#if canReserve}
				<button class="add" on:click={() => openBooking()}>
					<ion-icon icon={add}></ion-icon>
					{$t('reservations.reserve')}
				</button>
			{/if}
		</div>

		{#if list.length === 0}
			<p class="empty">{$t('reservations.none')}</p>
		{:else}
			<div class="rows">
				{#each list as r (r.id)}
					{@const active = isActive(r, $clock)}
					<button class="row" class:active on:click={() => openPass(r)}>
						<span class="icon"><ion-icon icon={mealIcons[r.meal]}></ion-icon></span>
						<span class="text">
							<span class="meal">{$t(`menu.${r.meal}`)}</span>
							<span class="when">{dayLabel(r.date, $clock)} · {slotLabel(r.slot)}</span>
						</span>
						{#if active}<span class="now">{$t('menu.now')}</span>{/if}
						<ion-icon class="chevron" icon={chevronForward}></ion-icon>
					</button>
				{/each}
			</div>
		{/if}
	</section>
{/if}

<ReservationSheet
	bind:isOpen={sheetOpen}
	preset={sheetPreset}
	{preferredMeal}
	on:done={(e) => dispatch('booked', e.detail)}
/>
<ReservationPass
	bind:isOpen={passOpen}
	reservations={list}
	startIndex={passIndex}
	{canReserve}
	on:change={(e) => switchToBooking({ date: e.detail.date, meal: e.detail.meal })}
	on:book={() => switchToBooking(null)}
/>

<style>
	.my-reservations {
		margin-top: 1.5rem;
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		margin-bottom: 0.6rem;
	}

	h2 {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 700;
	}

	button {
		font: inherit;
		color: inherit;
		border: none;
		cursor: pointer;
	}

	.add {
		display: flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0.35rem 0.8rem 0.35rem 0.6rem;
		border-radius: 999px;
		font-size: 0.85rem;
		font-weight: 600;
		background: rgba(var(--ion-color-primary-rgb), 0.12);
		color: var(--ion-color-primary);
	}

	.add ion-icon {
		font-size: 1.1rem;
	}

	.empty {
		margin: 0;
		padding: 1rem;
		border-radius: 1rem;
		text-align: center;
		font-size: 0.9rem;
		color: var(--ion-color-medium);
		background: var(--app-color-surface);
	}

	/* One card, rows split by hairlines, like an inset list */
	.rows {
		display: flex;
		flex-direction: column;
		border-radius: 1rem;
		overflow: hidden;
		background: var(--app-color-surface);
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 0.9rem;
		text-align: start;
		background: transparent;
	}

	.row + .row {
		border-top: 1px solid var(--app-color-border);
	}

	.row:active {
		background: rgba(var(--ion-color-primary-rgb), 0.06);
	}

	.icon {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 0.7rem;
		font-size: 1.15rem;
		background: rgba(var(--ion-color-primary-rgb), 0.12);
		color: var(--ion-color-primary);
	}

	.row.active .icon {
		background: var(--ion-color-primary);
		color: var(--ion-color-primary-contrast);
	}

	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.meal {
		font-weight: 600;
	}

	.when {
		font-size: 0.82rem;
		color: var(--ion-color-medium);
		font-variant-numeric: tabular-nums;
	}

	.now {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		font-size: 0.72rem;
		font-weight: 600;
		background: rgba(var(--ion-color-success-rgb), 0.15);
		color: var(--ion-color-success);
	}

	.chevron {
		flex: none;
		color: var(--ion-color-medium);
	}
</style>
