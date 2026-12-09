/*
 * Stand-in for the /reserve endpoint while it is not deployed (Config.reservations.mock).
 * Answers the same requests with the same status codes and bodies the real API should,
 * and enforces the same rules, so the client code paths are exercised end to end.
 *
 * Its "database" lives in localStorage on this device. Unlike the real server it does not
 * scope data per student (there is no token to check) and never reports a slot as full.
 */
import { sha256 } from 'js-sha256';
import type { WireRequest, WireReservation, WireResponse } from './api';
import { isReservable, isSlotOpen, mealSlots, sameSlot, slotEnd } from './schedule';

const DB_KEY = 'mockReservationServer';
const CODE_VERSION = 'AMR1';
const SIGNING_KEY = 'mock-signing-key';

function load(): WireReservation[] {
	try {
		return JSON.parse(localStorage.getItem(DB_KEY) ?? '[]');
	} catch {
		return [];
	}
}

function save(rows: WireReservation[]) {
	try {
		localStorage.setItem(DB_KEY, JSON.stringify(rows));
	} catch {
		// storage unavailable: the mock just forgets
	}
}

function base64url(text: string): string {
	const bytes = new TextEncoder().encode(text);
	let binary = '';
	bytes.forEach((b) => (binary += String.fromCharCode(b)));
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomId(): string {
	return typeof crypto !== 'undefined' && 'randomUUID' in crypto
		? crypto.randomUUID()
		: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Shaped like a signed token (version.payload.signature) so the QR has a realistic
// density; the real server would sign with a secret the entrance scanner can verify.
function issueCode(id: string, req: WireRequest, issuedAt: string): string {
	const payload = base64url(
		JSON.stringify({
			rid: id,
			sub: req.username,
			sid: req.student_id,
			d: req.date,
			m: req.meal,
			s: req.slot_start,
			e: req.slot_end,
			iat: issuedAt
		})
	);
	return `${CODE_VERSION}.${payload}.${sha256(`${SIGNING_KEY}.${payload}`).slice(0, 32)}`;
}

const ok = (status: number, body: unknown = null): WireResponse => ({ status, body });
const fail = (status: number, error: string): WireResponse => ({ status, body: { error } });

function validSlot(req: WireRequest): boolean {
	const slot = { start: req.slot_start, end: req.slot_end };
	return (
		isReservable(req.meal) &&
		mealSlots(req.meal).some((s) => sameSlot(s, slot)) &&
		isSlotOpen(req.date, slot, new Date())
	);
}

function hasStarted(row: WireReservation): boolean {
	return !isSlotOpen(row.date, { start: row.slot_start, end: row.slot_end }, new Date());
}

function route(method: string, path: string, body?: WireRequest): WireResponse {
	const rows = load();
	const id = decodeURIComponent(path.replace(/^\//, ''));

	if (method === 'GET' && !id) {
		const now = new Date();
		return ok(200, rows.filter((r) => slotEnd(r.date, { start: r.slot_start, end: r.slot_end }) > now));
	}

	if (method === 'POST' && !id && body) {
		if (!validSlot(body)) return fail(422, 'slot_closed');
		if (rows.some((r) => r.date === body.date && r.meal === body.meal)) return fail(409, 'duplicate');
		const issuedAt = new Date().toISOString();
		const newId = randomId();
		const row: WireReservation = {
			id: newId,
			date: body.date,
			meal: body.meal,
			slot_start: body.slot_start,
			slot_end: body.slot_end,
			code: issueCode(newId, body, issuedAt),
			issued_at: issuedAt
		};
		save([...rows, row]);
		return ok(201, row);
	}

	const existing = rows.find((r) => r.id === id);

	if (method === 'PUT' && body) {
		if (!existing) return fail(404, 'not_found');
		if (hasStarted(existing) || !validSlot(body)) return fail(422, 'slot_closed');
		if (rows.some((r) => r.id !== id && r.date === body.date && r.meal === body.meal)) return fail(409, 'duplicate');
		const issuedAt = new Date().toISOString();
		const row: WireReservation = {
			...existing,
			date: body.date,
			meal: body.meal,
			slot_start: body.slot_start,
			slot_end: body.slot_end,
			code: issueCode(id, body, issuedAt),
			issued_at: issuedAt
		};
		save(rows.map((r) => (r.id === id ? row : r)));
		return ok(200, row);
	}

	if (method === 'DELETE') {
		if (!existing) return fail(404, 'not_found');
		if (hasStarted(existing)) return fail(422, 'slot_closed');
		save(rows.filter((r) => r.id !== id));
		return ok(204);
	}

	return fail(405, 'method_not_allowed');
}

export async function handleMockRequest(method: string, path: string, body?: WireRequest): Promise<WireResponse> {
	await new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 350));
	return route(method, path, body);
}
