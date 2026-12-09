<!--
    QR passes for all upcoming reservations, one per page (swipe between them).
    Opens on `startIndex`; change/cancel are offered until the slot starts.
-->
<script lang="ts">
	import { createEventDispatcher, tick } from 'svelte';
	import { qr } from '@svelte-put/qr/svg';
	import { add } from 'ionicons/icons';
	import BottomSheet from '$common/BottomSheet.svelte';
	import { t } from '$methods/i18n';
	import { clock } from '$services/reservations/reservationStore';
	import { isActive, isSlotOpen } from '$services/reservations/schedule';
	import type { Reservation } from '$services/reservations/types';
	import { confirmAndCancel, dayLabel, slotLabel } from './reservationUi';

	export let isOpen = false;
	export let reservations: Reservation[] = [];
	export let startIndex = 0;
	/** Shows the "+" (new reservation) button in the header. */
	export let canReserve = true;

	const dispatch = createEventDispatcher<{ change: Reservation; book: void }>();

	let track: HTMLElement;
	let index = 0;
	let busy = false;

	async function scrollToStart() {
		index = Math.min(startIndex, Math.max(reservations.length - 1, 0));
		await tick();
		requestAnimationFrame(() => track?.scrollTo({ left: index * track.clientWidth, behavior: 'instant' }));
	}

	function onScroll() {
		if (track?.clientWidth) index = Math.round(track.scrollLeft / track.clientWidth);
	}

	function goTo(i: number) {
		track?.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
	}

	async function cancel(r: Reservation) {
		busy = true;
		await confirmAndCancel(r);
		busy = false;
	}

	// Close once the last pass is cancelled or expires
	$: if (isOpen && reservations.length === 0) isOpen = false;
	$: if (index > reservations.length - 1) index = Math.max(reservations.length - 1, 0);
</script>

<BottomSheet
	bind:isOpen
	title={$t('reservations.myPasses')}
	subtitle={reservations.length > 1 ? `${index + 1} / ${reservations.length}` : undefined}
	actionIcon={add}
	actionLabel={$t('reservations.title')}
	onAction={canReserve ? () => dispatch('book') : undefined}
	autoHeight
	on:ionModalWillPresent={scrollToStart}
>
	<div class="track" bind:this={track} on:scroll={onScroll}>
		{#each reservations as r (r.id)}
			{@const open = isSlotOpen(r.date, r.slot, $clock)}
			<section class="pass">
				<div class="pass-head">
					<h3>{$t(`menu.${r.meal}`)}</h3>
					{#if isActive(r, $clock)}<span class="now">{$t('menu.now')}</span>{/if}
				</div>
				<p class="when">{dayLabel(r.date, $clock)} · {slotLabel(r.slot)}</p>

				<div class="qr-box">
					<svg use:qr={{ data: r.code, errorCorrectionLevel: 'M', margin: 1 }} aria-label="QR" />
				</div>

				{#if open}
					<!-- ion-button renders a native <button>, so it is keyboard-accessible -->
					<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
					<div class="actions">
						<ion-button fill="clear" mode="ios" disabled={busy} on:click={() => dispatch('change', r)}>
							{$t('reservations.change')}
						</ion-button>
						<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
						<ion-button fill="clear" mode="ios" color="danger" disabled={busy} on:click={() => cancel(r)}>
							{$t('reservations.cancel')}
						</ion-button>
					</div>
				{:else}
					<p class="hint">{$t('reservations.showAtEntrance')}</p>
				{/if}
			</section>
		{/each}
	</div>

	{#if reservations.length > 1}
		<div class="dots">
			{#each reservations as r, i (r.id)}
				<button class="dot" class:current={i === index} aria-label={`${i + 1}`} on:click={() => goTo(i)}></button>
			{/each}
		</div>
	{/if}
</BottomSheet>

<style>
	.track {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		/* bleed to the sheet edges so each page snaps to the full width */
		margin: 0 calc(-1 * var(--padding-start, 1rem));
	}

	.track::-webkit-scrollbar {
		display: none;
	}

	.pass {
		flex: 0 0 100%;
		scroll-snap-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.5rem 1rem 0;
		box-sizing: border-box;
	}

	.pass-head {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	h3 {
		margin: 0;
		font-size: 1.3rem;
		font-weight: 700;
	}

	.now {
		padding: 0.15rem 0.55rem;
		border-radius: 999px;
		font-size: 0.75rem;
		font-weight: 600;
		background: rgba(var(--ion-color-success-rgb), 0.15);
		color: var(--ion-color-success);
	}

	.when {
		margin: 0.25rem 0 1rem;
		color: var(--ion-color-medium);
		font-variant-numeric: tabular-nums;
	}

	.qr-box {
		width: min(72vw, 17rem);
		aspect-ratio: 1;
		padding: 0.9rem;
		box-sizing: border-box;
		border-radius: 1.25rem;
		/* always black on white so scanners read it in dark mode too */
		background: #fff;
		color: #000;
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
	}

	.qr-box svg {
		width: 100%;
		height: 100%;
		shape-rendering: crispEdges;
	}

	.actions {
		display: flex;
		justify-content: center;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.hint {
		margin: 1rem 0 0;
		font-size: 0.85rem;
		color: var(--ion-color-medium);
	}

	.dots {
		display: flex;
		justify-content: center;
		gap: 0.4rem;
		margin-top: 1rem;
	}

	.dot {
		width: 0.45rem;
		height: 0.45rem;
		padding: 0;
		border: none;
		border-radius: 50%;
		background: var(--ion-color-step-300, #b3b3b3);
		cursor: pointer;
	}

	.dot.current {
		background: var(--ion-color-primary);
	}
</style>
