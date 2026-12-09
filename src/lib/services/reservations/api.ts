/*
 * Client for the restaurant reservations API (Config.reservations.apiBase).
 *
 * Contract (JSON, snake_case like the other api.aristomate.auth.gr endpoints).
 * Every request carries `Authorization: Bearer <OIDC access token>` so the server
 * can verify the student instead of trusting the body.
 *
 *   GET    /reserve           -> 200 WireReservation[]   the student's upcoming reservations
 *   POST   /reserve           -> 201 WireReservation     body: WireRequest
 *   PUT    /reserve/{id}      -> 200 WireReservation     body: WireRequest (new slot, code is re-issued)
 *   DELETE /reserve/{id}      -> 204
 *
 * Errors: { "error": "slot_full" | "slot_closed" | "duplicate" | "not_found" }
 *   with 409 (slot_full, duplicate), 422 (slot_closed), 404 (not_found), 401/403 (auth).
 *
 * While Config.reservations.mock is set, the same requests are answered by
 * mockServer.ts instead of the network; everything else here runs as in production.
 */
import { Capacitor } from '@capacitor/core';
import Config from '$src/app.config';
import { neoUniversisGet } from '$services/dataService';
import { getAccessToken } from '$services/universis/dataService/core';
import { AuthExpiredError } from '$services/errors';
import { getLocale } from '$methods/i18n';
import { handleMockRequest } from './mockServer';
import { ReservationError, type Meal, type Reservation, type ReservationErrorReason, type ReservationRequest } from './types';

export type WireRequest = {
	username: string;
	student_id: string;
	date: string; // YYYY-MM-DD
	meal: Meal;
	slot_start: string; // HH:MM
	slot_end: string; // HH:MM
	locale: string;
	platform: string; // ios | android | web
};

export type WireReservation = {
	id: string;
	date: string;
	meal: Meal;
	slot_start: string;
	slot_end: string;
	code: string;
	issued_at: string;
};

export type WireResponse = { status: number; body: unknown };
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

async function getAuthHeader(): Promise<string | null> {
	try {
		return `Bearer ${await getAccessToken()}`;
	} catch (error) {
		// The mock server does not check tokens, so a missing session (e.g. the web dev
		// build) should not block testing the flow.
		if (Config.reservations.mock) return null;
		throw error instanceof AuthExpiredError ? new ReservationError('auth') : error;
	}
}

// Cached by neoUniversisGet in the persistent cache, which is wiped on logout.
async function getIdentity(): Promise<Pick<WireRequest, 'username' | 'student_id'>> {
	try {
		const me = await neoUniversisGet('Students/me', { lifetime: 86400 });
		return {
			username: String(me.person?.email ?? '').split('@')[0],
			student_id: String(me.studentIdentifier ?? '')
		};
	} catch (error) {
		if (Config.reservations.mock) return { username: 'mock-student', student_id: '0000000' };
		throw error instanceof AuthExpiredError ? new ReservationError('auth') : new ReservationError('network', String(error));
	}
}

async function send(method: Method, path: string, body?: WireRequest): Promise<WireResponse> {
	const auth = await getAuthHeader();
	if (Config.reservations.mock) return handleMockRequest(method, path, body);

	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 10_000);
	let response: Response;
	try {
		response = await fetch(`${Config.reservations.apiBase}${path}`, {
			method,
			headers: {
				...(auth ? { Authorization: auth } : {}),
				...(body ? { 'Content-Type': 'application/json' } : {})
			},
			body: body ? JSON.stringify(body) : undefined,
			signal: controller.signal
		});
	} catch (error) {
		throw new ReservationError('network', String(error));
	} finally {
		clearTimeout(timeout);
	}
	const text = await response.text();
	let parsed: unknown = null;
	try {
		parsed = text ? JSON.parse(text) : null;
	} catch {
		// non-JSON error page; the status code still tells us what happened
	}
	return { status: response.status, body: parsed };
}

const KNOWN_REASONS: ReservationErrorReason[] = ['slot_full', 'slot_closed', 'duplicate', 'not_found'];

function check(res: WireResponse): unknown {
	if (res.status >= 200 && res.status < 300) return res.body;
	const reason = (res.body as { error?: string } | null)?.error as ReservationErrorReason | undefined;
	if (reason && KNOWN_REASONS.includes(reason)) throw new ReservationError(reason);
	if (res.status === 401 || res.status === 403) throw new ReservationError('auth');
	if (res.status === 404) throw new ReservationError('not_found');
	throw new ReservationError('unknown', `HTTP ${res.status}`);
}

function fromWire(w: WireReservation): Reservation {
	if (!w?.id || !w.code || !w.date || !w.meal || !w.slot_start || !w.slot_end) {
		throw new ReservationError('unknown', 'Malformed reservation in API response');
	}
	return {
		id: String(w.id),
		date: w.date,
		meal: w.meal,
		slot: { start: w.slot_start, end: w.slot_end },
		code: w.code,
		issuedAt: w.issued_at
	};
}

async function toWire(req: ReservationRequest): Promise<WireRequest> {
	return {
		...(await getIdentity()),
		date: req.date,
		meal: req.meal,
		slot_start: req.slot.start,
		slot_end: req.slot.end,
		locale: getLocale(),
		platform: Capacitor.getPlatform()
	};
}

export async function listReservations(): Promise<Reservation[]> {
	const body = check(await send('GET', ''));
	return (Array.isArray(body) ? body : []).map(fromWire);
}

export async function createReservation(req: ReservationRequest): Promise<Reservation> {
	return fromWire(check(await send('POST', '', await toWire(req))) as WireReservation);
}

export async function updateReservation(id: string, req: ReservationRequest): Promise<Reservation> {
	return fromWire(check(await send('PUT', `/${encodeURIComponent(id)}`, await toWire(req))) as WireReservation);
}

export async function deleteReservation(id: string): Promise<void> {
	check(await send('DELETE', `/${encodeURIComponent(id)}`));
}
