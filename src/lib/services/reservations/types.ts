export type Meal = 'breakfast' | 'lunch' | 'dinner';

/** A one-hour seating slot, as local "HH:MM" times. */
export type Slot = { start: string; end: string };

/** What the student picks in the UI. */
export type ReservationRequest = {
	date: string; // local "YYYY-MM-DD"
	meal: Meal;
	slot: Slot;
};

export type Reservation = ReservationRequest & {
	id: string;
	/** Opaque string issued by the API, shown as a QR code at the entrance. */
	code: string;
	issuedAt: string; // ISO timestamp
};

export type ReservationErrorReason =
	| 'slot_full' // no seats left in that slot
	| 'slot_closed' // the slot has started or is outside the 7-day window
	| 'duplicate' // already holding a reservation for that meal
	| 'not_found' // the reservation no longer exists on the server
	| 'auth' // session expired
	| 'network' // request never reached the server
	| 'unknown';

export class ReservationError extends Error {
	reason: ReservationErrorReason;

	constructor(reason: ReservationErrorReason, message: string = reason) {
		super(message);
		this.name = 'ReservationError';
		this.reason = reason;
	}
}
