<!--
    Reservations entry point on the menu page. Reserving is optional, so it stays out of
    the page flow: a single floating button that adapts to the student's state.

      no reservations  -> muted ticket button, opens the booking sheet
      has reservations -> muted QR button (+ count), opens the passes
      a pass is active -> highlighted "Show QR" pill, opens that pass

    Must be placed directly inside <ion-content> (the button uses slot="fixed").
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { qrCode, qrCodeOutline, ticketOutline } from 'ionicons/icons';
	import { t } from '$methods/i18n';
	import { clock, syncReservations, upcomingReservations } from '$services/reservations/reservationStore';
	import { isActive } from '$services/reservations/schedule';
	import type { Meal, Reservation } from '$services/reservations/types';
	import ReservationPass from './ReservationPass.svelte';
	import ReservationSheet from './ReservationSheet.svelte';

	/** False while the restaurant is closed (holidays): existing passes stay reachable. */
	export let canReserve = true;
	/** Meal suggested when booking (the tab being viewed). */
	export let preferredMeal: Meal = 'lunch';

	let sheetOpen = false;
	let sheetPreset: { date: string; meal: Meal } | null = null;
	let passOpen = false;
	let passIndex = 0;

	onMount(syncReservations);

	$: list = $upcomingReservations;
	$: activeIndex = list.findIndex((r) => isActive(r, $clock));

	function openPass(index: number) {
		passIndex = index;
		passOpen = true;
	}

	function openBooking(preset: { date: string; meal: Meal } | null = null) {
		sheetPreset = preset;
		sheetOpen = true;
	}

	function onFab() {
		if (list.length === 0) openBooking();
		else openPass(Math.max(activeIndex, 0));
	}

	// Leaving the passes for the booking sheet: close one before opening the other
	async function switchToBooking(preset: { date: string; meal: Meal } | null) {
		passOpen = false;
		await tick();
		openBooking(preset);
	}

	// After booking or changing, show the new pass straight away
	async function onBooked(r: Reservation) {
		await tick();
		openPass(Math.max(list.findIndex((x) => x.id === r.id), 0));
	}
</script>

{#if list.length > 0 || canReserve}
	<!-- Centered like the calendar's "add event" chip. The slot is spread so Svelte sets the
	     DOM attribute instead of treating it as a Svelte slot. -->
	<div {...{ slot: 'fixed' }} class="fab-wrap">
		<button class="fab" class:active={activeIndex >= 0} on:click={onFab}>
			{#if activeIndex >= 0}
				<ion-icon icon={qrCode}></ion-icon>
				{$t('reservations.showQr')}
			{:else if list.length > 0}
				<ion-icon icon={qrCodeOutline}></ion-icon>
				{$t('reservations.myPasses')}
				{#if list.length > 1}<span class="count">{list.length}</span>{/if}
			{:else}
				<ion-icon icon={ticketOutline}></ion-icon>
				{$t('reservations.title')}
			{/if}
		</button>
	</div>
{/if}

<ReservationSheet
	bind:isOpen={sheetOpen}
	preset={sheetPreset}
	{preferredMeal}
	on:done={(e) => onBooked(e.detail)}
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
	.fab-wrap {
		/* Not relative to ion-content: on this page it runs past the tab bar (by the header's
		   height). `fixed` resolves against Ionic's page container instead (its CSS containment
		   makes it the containing block), which ends at the tab bar, the same box the
		   calendar's chip sits in, so the same 1rem lines them up. */
		position: fixed;
		bottom: 1rem;
		left: 0;
		right: 0;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	/* Same liquid-glass chip as the calendar's "add event" (CalendarPage.svelte). */
	.fab {
		pointer-events: auto;
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		height: 2.75rem;
		padding: 0 1.35rem 0 1.1rem;
		border-radius: 999px;
		font: inherit;
		font-size: 0.95rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		cursor: pointer;
		background: rgba(var(--ion-color-primary-rgb), 0.18);
		color: var(--ion-color-primary);
		border: 1px solid rgba(var(--ion-color-primary-contrast-rgb), 0.1);
		box-shadow: var(--shadow-md);
		-webkit-backdrop-filter: blur(16px) saturate(180%);
		backdrop-filter: blur(16px) saturate(180%);
		transition:
			transform 0.15s ease,
			background 0.15s ease;
	}

	.fab:active {
		transform: scale(0.94);
		background: rgba(var(--ion-color-primary-rgb), 0.3);
	}

	.fab ion-icon {
		font-size: 1.3rem;
	}

	/* An active pass is the one moment it should stand out: solid instead of glass */
	.fab.active {
		background: var(--ion-color-primary);
		color: var(--ion-color-primary-contrast);
	}

	.fab.active:active {
		background: var(--ion-color-primary-shade);
	}

	.count {
		position: absolute;
		top: -0.15rem;
		right: -0.15rem;
		min-width: 1.15rem;
		height: 1.15rem;
		padding: 0 0.25rem;
		box-sizing: border-box;
		border-radius: 999px;
		font-size: 0.7rem;
		font-weight: 700;
		line-height: 1.15rem;
		background: var(--ion-color-primary);
		color: var(--ion-color-primary-contrast);
	}
</style>
