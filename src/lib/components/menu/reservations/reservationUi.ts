import { get } from 'svelte/store';
import { alertController, toastController } from 'ionic-svelte';
import { locale, t } from '$methods/i18n';
import { cancelReservation } from '$services/reservations/reservationStore';
import { dateKey, parseDateKey } from '$services/reservations/schedule';
import { ReservationError, type Reservation, type Slot } from '$services/reservations/types';

export const slotLabel = (slot: Slot) => `${slot.start}–${slot.end}`;

const dateLocale = () => (get(locale) === 'el' ? 'el-GR' : 'en-GB');

/** "Today", "Tomorrow", or e.g. "Fri 11/12". */
export function dayLabel(date: string, now: Date): string {
	if (date === dateKey(now)) return get(t)('menu.today');
	if (date === dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return get(t)('menu.tomorrow');
	return parseDateKey(date).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'numeric' });
}

/** Heading for a day: "Today" / "Tomorrow" / the weekday, with the full date underneath. */
export function dayHeading(date: string, now: Date): { title: string; subtitle: string } {
	const d = parseDateKey(date);
	const weekday = d.toLocaleDateString(dateLocale(), { weekday: 'long' });
	const dayMonth = d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' });
	const relative =
		date === dateKey(now)
			? 'menu.today'
			: date === dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
				? 'menu.tomorrow'
				: null;
	return relative
		? { title: get(t)(relative), subtitle: `${weekday}, ${dayMonth}` }
		: { title: weekday.charAt(0).toUpperCase() + weekday.slice(1), subtitle: dayMonth };
}

export const weekdayShort = (date: string) =>
	parseDateKey(date).toLocaleDateString(dateLocale(), { weekday: 'short' });

export async function showToast(message: string, color: 'success' | 'danger' = 'success') {
	const toast = await toastController.create({
		message,
		color,
		duration: 2500,
		mode: 'ios',
		// top: at the bottom it would cover the sheet's buttons
		position: 'top',
		cssClass: 'custom-toast'
	});
	await toast.present();
}

export function showReservationError(error: unknown) {
	console.error('[reservations]', error);
	const reason = error instanceof ReservationError ? error.reason : 'unknown';
	return showToast(get(t)(`reservations.error.${reason}`), 'danger');
}

/** Asks for confirmation, then cancels. Resolves true if the reservation was cancelled. */
export async function confirmAndCancel(reservation: Reservation): Promise<boolean> {
	const $t = get(t);
	const alert = await alertController.create({
		header: $t('reservations.cancelConfirm'),
		message: `${$t(`menu.${reservation.meal}`)} · ${dayLabel(reservation.date, new Date())} · ${slotLabel(reservation.slot)}`,
		mode: 'ios',
		buttons: [
			{ text: $t('reservations.keep'), role: 'cancel' },
			{ text: $t('reservations.cancel'), role: 'destructive' }
		]
	});
	await alert.present();
	const { role } = await alert.onDidDismiss();
	if (role !== 'destructive') return false;

	try {
		await cancelReservation(reservation.id);
		await showToast($t('reservations.cancelled'));
		return true;
	} catch (error) {
		await showReservationError(error);
		return false;
	}
}
