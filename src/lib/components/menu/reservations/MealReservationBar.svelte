<!--
    Reservation state for one day + meal, shown inside the menu card under the meal tabs.

      reserved         -> QR + time; tap to open the full pass (change / cancel)
      pass is active   -> the QR grows so it can be scanned straight from the page
      walk-in meal     -> a short hint, no button
      open slots left  -> "Reserve a seat" button
      otherwise        -> nothing (past day, outside the booking window, restaurant closed)
-->
<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { qr } from '@svelte-put/qr/svg';
	import { chevronForward, informationCircleOutline, ticketOutline } from 'ionicons/icons';
	import { t } from '$methods/i18n';
	import { clock, upcomingReservations } from '$services/reservations/reservationStore';
	import { isActive, isReservable, isSlotOpen, mealSlots, windowDays } from '$services/reservations/schedule';
	import type { Meal, Reservation } from '$services/reservations/types';
	import { slotLabel } from './reservationUi';

	/** Local "YYYY-MM-DD". */
	export let date: string;
	export let meal: Meal;
	/** False while the restaurant is closed: existing passes still show. */
	export let canReserve = true;

	const dispatch = createEventDispatcher<{ book: { date: string; meal: Meal }; open: Reservation }>();

	$: reservation = $upcomingReservations.find((r) => r.date === date && r.meal === meal) ?? null;
	$: active = reservation !== null && isActive(reservation, $clock);
	$: walkIn = !isReservable(meal);
	$: inWindow = windowDays($clock).includes(date);
	$: anyOpen = !walkIn && mealSlots(meal).some((s) => isSlotOpen(date, s, $clock));
</script>

{#if reservation}
	<div class="bar">
		<button class="pass" class:active on:click={() => reservation && dispatch('open', reservation)}>
			<span class="qr-box">
				<svg use:qr={{ data: reservation.code, errorCorrectionLevel: 'M', margin: 1 }} aria-label="QR" />
			</span>
			<span class="info">
				<span class="time">
					{$t('reservations.booked', { time: slotLabel(reservation.slot) })}
					{#if active}<span class="now">{$t('menu.now')}</span>{/if}
				</span>
				<span class="sub">
					{active || !isSlotOpen(reservation.date, reservation.slot, $clock)
						? $t('reservations.showAtEntrance')
						: $t('reservations.manage')}
				</span>
			</span>
			{#if !active}<ion-icon class="chevron" icon={chevronForward}></ion-icon>{/if}
		</button>
	</div>
{:else if walkIn && inWindow}
	<div class="bar">
		<p class="hint">
			<ion-icon icon={informationCircleOutline}></ion-icon>
			{$t('reservations.walkIn')}
		</p>
	</div>
{:else if canReserve && anyOpen}
	<div class="bar">
		<button class="reserve" on:click={() => dispatch('book', { date, meal })}>
			<ion-icon icon={ticketOutline}></ion-icon>
			{$t('reservations.title')}
		</button>
	</div>
{:else if canReserve && inWindow && !walkIn}
	<div class="bar">
		<p class="hint">{$t('reservations.noSlots')}</p>
	</div>
{/if}

<style>
	.bar {
		padding: 0.75rem 0.75rem 0;
	}

	button {
		font: inherit;
		color: inherit;
		border: none;
		cursor: pointer;
	}

	.reserve {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		height: 2.75rem;
		border-radius: 999px;
		font-size: 0.95rem;
		font-weight: 600;
		background: rgba(var(--ion-color-primary-rgb), 0.12);
		color: var(--ion-color-primary);
		transition:
			transform 0.15s ease,
			background 0.15s ease;
	}

	.reserve:active {
		transform: scale(0.98);
		background: rgba(var(--ion-color-primary-rgb), 0.22);
	}

	.reserve ion-icon {
		font-size: 1.25rem;
	}

	.pass {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.6rem;
		border-radius: 1rem;
		text-align: start;
		background: rgba(var(--ion-color-primary-rgb), 0.08);
		border: 1px solid rgba(var(--ion-color-primary-rgb), 0.2);
	}

	.qr-box {
		flex: none;
		width: 4.5rem;
		aspect-ratio: 1;
		padding: 0.3rem;
		box-sizing: border-box;
		border-radius: 0.6rem;
		/* always black on white so scanners read it in dark mode too */
		background: #fff;
		color: #000;
	}

	.qr-box svg {
		display: block;
		width: 100%;
		height: 100%;
		shape-rendering: crispEdges;
	}

	.info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.time {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.sub {
		font-size: 0.8rem;
		color: var(--ion-color-medium);
	}

	.chevron {
		flex: none;
		color: var(--ion-color-medium);
	}

	.now {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		font-size: 0.72rem;
		font-weight: 600;
		background: rgba(var(--ion-color-success-rgb), 0.15);
		color: var(--ion-color-success);
	}

	/* While the pass is active it is scanned from the page: big QR, centred */
	.pass.active {
		flex-direction: column;
		text-align: center;
		padding: 1rem;
	}

	.pass.active .qr-box {
		width: min(60vw, 14rem);
		padding: 0.75rem;
		border-radius: 1rem;
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
	}

	.pass.active .info,
	.pass.active .time {
		align-items: center;
		justify-content: center;
	}

	.hint {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		margin: 0;
		font-size: 0.85rem;
		text-align: center;
		color: var(--ion-color-medium);
	}
</style>
