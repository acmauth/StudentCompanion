import { derived, get, readable } from 'svelte/store';
import { createReservation, deleteReservation, listReservations, updateReservation } from './api';
import { reservations } from './persistedReservations';
import { isReservable, isSlotOpen, mealSlots, sameSlot, upcoming } from './schedule';
import { ReservationError, type Reservation, type ReservationRequest } from './types';

export { reservations };

/** Current time, ticking every 30 s so "active" and "can change" states stay current. */
export const clock = readable(new Date(), (set) => {
	const timer = setInterval(() => set(new Date()), 30_000);
	return () => clearInterval(timer);
});

/** Reservations that have not ended yet, soonest first. */
export const upcomingReservations = derived([reservations, clock], ([$list, $now]) => upcoming($list, $now));

function assertBookable(req: ReservationRequest) {
	const known = isReservable(req.meal) && mealSlots(req.meal).some((s) => sameSlot(s, req.slot));
	if (!known || !isSlotOpen(req.date, req.slot, new Date())) throw new ReservationError('slot_closed');
}

function findOwn(id: string): Reservation {
	const existing = get(reservations).find((r) => r.id === id);
	if (!existing) throw new ReservationError('not_found');
	if (!isSlotOpen(existing.date, existing.slot, new Date())) throw new ReservationError('slot_closed');
	return existing;
}

function upsert(reservation: Reservation) {
	reservations.update((list) => [...list.filter((r) => r.id !== reservation.id), reservation]);
}

function remove(id: string) {
	reservations.update((list) => list.filter((r) => r.id !== id));
}

export async function reserve(req: ReservationRequest): Promise<Reservation> {
	assertBookable(req);
	if (get(reservations).some((r) => r.date === req.date && r.meal === req.meal)) {
		throw new ReservationError('duplicate');
	}
	const created = await createReservation(req);
	upsert(created);
	return created;
}

export async function changeReservation(id: string, req: ReservationRequest): Promise<Reservation> {
	findOwn(id);
	assertBookable(req);
	try {
		const updated = await updateReservation(id, req);
		upsert(updated);
		return updated;
	} catch (error) {
		if (error instanceof ReservationError && error.reason === 'not_found') remove(id);
		throw error;
	}
}

export async function cancelReservation(id: string): Promise<void> {
	findOwn(id);
	try {
		await deleteReservation(id);
	} catch (error) {
		// Already gone on the server: drop the local copy too
		if (!(error instanceof ReservationError && error.reason === 'not_found')) throw error;
	}
	remove(id);
}

/** Refresh from the server; offline, keep the local copy minus finished reservations. */
export async function syncReservations(): Promise<void> {
	try {
		reservations.set(await listReservations());
	} catch (error) {
		console.warn('[reservations] Sync failed, keeping local copy:', error);
		reservations.set(upcoming(get(reservations), new Date()));
	}
}
