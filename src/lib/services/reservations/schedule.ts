// Pure time logic for meal reservations: no stores, no I/O, so it can be unit tested.
// All dates and times are the device's local time (the restaurant runs on Greek time).
import type { Meal, Reservation, Slot } from './types';

export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner'];

/** Serving hours; each is split into SLOT_MINUTES-long slots. */
export const MEAL_HOURS: Record<Meal, { open: string; close: string }> = {
	breakfast: { open: '08:30', close: '10:30' },
	lunch: { open: '12:30', close: '16:30' },
	dinner: { open: '18:00', close: '21:00' }
};

/** Meals served walk-in, without a reservation. */
export const WALK_IN_MEALS: Meal[] = ['breakfast'];

export const RESERVABLE_MEALS: Meal[] = MEALS.filter((m) => !WALK_IN_MEALS.includes(m));

export const isReservable = (meal: Meal) => RESERVABLE_MEALS.includes(meal);

export const SLOT_MINUTES = 60;

/** Bookable days, today included. */
export const WINDOW_DAYS = 7;

/** A pass counts as "active" from this many minutes before its slot until the slot ends. */
export const ACTIVE_LEAD_MINUTES = 15;

const pad = (n: number) => String(n).padStart(2, '0');

export function toMinutes(hhmm: string): number {
	const [h, m] = hhmm.split(':').map(Number);
	return h * 60 + m;
}

export function fromMinutes(total: number): string {
	return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export function mealSlots(meal: Meal): Slot[] {
	const close = toMinutes(MEAL_HOURS[meal].close);
	const slots: Slot[] = [];
	for (let start = toMinutes(MEAL_HOURS[meal].open); start + SLOT_MINUTES <= close; start += SLOT_MINUTES) {
		slots.push({ start: fromMinutes(start), end: fromMinutes(start + SLOT_MINUTES) });
	}
	return slots;
}

export function sameSlot(a: Slot, b: Slot): boolean {
	return a.start === b.start && a.end === b.end;
}

/** Local "YYYY-MM-DD" (not toISOString, which would shift to UTC). */
export function dateKey(date: Date): string {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight of a "YYYY-MM-DD" key. */
export function parseDateKey(key: string): Date {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(y, m - 1, d);
}

/** The WINDOW_DAYS bookable dates, starting today. */
export function windowDays(now: Date): string[] {
	return Array.from({ length: WINDOW_DAYS }, (_, i) =>
		dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i))
	);
}

export function slotStart(date: string, slot: Slot): Date {
	const d = parseDateKey(date);
	d.setMinutes(toMinutes(slot.start));
	return d;
}

export function slotEnd(date: string, slot: Slot): Date {
	const d = parseDateKey(date);
	d.setMinutes(toMinutes(slot.end));
	return d;
}

/** A slot can be booked, and a booking in it changed or cancelled, only before it starts. */
export function isSlotOpen(date: string, slot: Slot, now: Date): boolean {
	return windowDays(now).includes(date) && slotStart(date, slot) > now;
}

export function isActive(r: Reservation, now: Date): boolean {
	const from = slotStart(r.date, r.slot).getTime() - ACTIVE_LEAD_MINUTES * 60_000;
	return now.getTime() >= from && now < slotEnd(r.date, r.slot);
}

export function isExpired(r: Reservation, now: Date): boolean {
	return now >= slotEnd(r.date, r.slot);
}

/** Not-yet-finished reservations, soonest first. */
export function upcoming(list: Reservation[], now: Date): Reservation[] {
	return list
		.filter((r) => !isExpired(r, now))
		.sort((a, b) => slotStart(a.date, a.slot).getTime() - slotStart(b.date, b.slot).getTime());
}

/** The first reservable meal that still has an open slot on `date`, preferring `preferred`. */
export function firstOpenMeal(date: string, now: Date, preferred?: Meal): Meal | null {
	const order =
		preferred && isReservable(preferred)
			? [preferred, ...RESERVABLE_MEALS.filter((m) => m !== preferred)]
			: RESERVABLE_MEALS;
	return order.find((meal) => mealSlots(meal).some((s) => isSlotOpen(date, s, now))) ?? null;
}
