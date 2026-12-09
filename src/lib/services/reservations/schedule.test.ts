import { describe, it, expect } from 'vitest';
import {
	dateKey,
	firstOpenMeal,
	isActive,
	isExpired,
	isSlotOpen,
	mealSlots,
	upcoming,
	windowDays
} from './schedule';
import type { Reservation } from './types';

// Wednesday 9 December 2026, 13:00 local time
const NOW = new Date(2026, 11, 9, 13, 0);

const res = (date: string, start: string, end: string, id = start): Reservation => ({
	id,
	date,
	meal: 'lunch',
	slot: { start, end },
	code: 'x',
	issuedAt: ''
});

describe('mealSlots', () => {
	it('splits each meal into one-hour slots within its serving hours', () => {
		expect(mealSlots('breakfast')).toEqual([
			{ start: '08:30', end: '09:30' },
			{ start: '09:30', end: '10:30' }
		]);
		expect(mealSlots('lunch').map((s) => s.start)).toEqual(['12:30', '13:30', '14:30', '15:30']);
		expect(mealSlots('dinner').map((s) => s.start)).toEqual(['18:00', '19:00', '20:00']);
	});
});

describe('windowDays', () => {
	it('covers today plus the next six days, in local time', () => {
		expect(windowDays(NOW)).toEqual([
			'2026-12-09',
			'2026-12-10',
			'2026-12-11',
			'2026-12-12',
			'2026-12-13',
			'2026-12-14',
			'2026-12-15'
		]);
	});

	it('rolls over month and year boundaries', () => {
		const days = windowDays(new Date(2026, 11, 29, 23, 30));
		expect(days[0]).toBe('2026-12-29');
		expect(days[6]).toBe('2027-01-04');
	});

	it('uses the local date just after midnight', () => {
		expect(dateKey(new Date(2026, 11, 10, 0, 5))).toBe('2026-12-10');
	});
});

describe('isSlotOpen', () => {
	it('is open only before the slot starts', () => {
		expect(isSlotOpen('2026-12-09', { start: '12:30', end: '13:30' }, NOW)).toBe(false); // in progress
		expect(isSlotOpen('2026-12-09', { start: '13:30', end: '14:30' }, NOW)).toBe(true);
		expect(isSlotOpen('2026-12-09', { start: '13:00', end: '14:00' }, NOW)).toBe(false); // starts right now
	});

	it('is closed outside the 7-day window', () => {
		expect(isSlotOpen('2026-12-15', { start: '12:30', end: '13:30' }, NOW)).toBe(true);
		expect(isSlotOpen('2026-12-16', { start: '12:30', end: '13:30' }, NOW)).toBe(false);
		expect(isSlotOpen('2026-12-08', { start: '18:00', end: '19:00' }, NOW)).toBe(false);
	});
});

describe('isActive / isExpired', () => {
	it('activates 15 minutes before the slot and expires at its end', () => {
		const r = res('2026-12-09', '13:30', '14:30');
		expect(isActive(r, new Date(2026, 11, 9, 13, 10))).toBe(false);
		expect(isActive(r, new Date(2026, 11, 9, 13, 15))).toBe(true);
		expect(isActive(r, new Date(2026, 11, 9, 14, 29))).toBe(true);
		expect(isActive(r, new Date(2026, 11, 9, 14, 30))).toBe(false);
		expect(isExpired(r, new Date(2026, 11, 9, 14, 30))).toBe(true);
	});
});

describe('upcoming', () => {
	it('drops finished reservations and sorts the rest by start time', () => {
		const list = [
			res('2026-12-10', '12:30', '13:30', 'tomorrow'),
			res('2026-12-09', '12:00', '13:00', 'finished'),
			res('2026-12-09', '12:30', '13:30', 'ongoing')
		];
		expect(upcoming(list, NOW).map((r) => r.id)).toEqual(['ongoing', 'tomorrow']);
	});
});

describe('firstOpenMeal', () => {
	it('keeps the preferred meal while it still has open slots', () => {
		expect(firstOpenMeal('2026-12-09', NOW, 'lunch')).toBe('lunch');
	});

	it('never suggests breakfast, which is walk-in only', () => {
		const earlyMorning = new Date(2026, 11, 9, 7, 0);
		expect(firstOpenMeal('2026-12-09', earlyMorning, 'breakfast')).toBe('lunch');
		expect(firstOpenMeal('2026-12-09', earlyMorning)).toBe('lunch');
	});

	it('falls forward to a later meal once the preferred one is over', () => {
		expect(firstOpenMeal('2026-12-09', new Date(2026, 11, 9, 16, 0), 'lunch')).toBe('dinner');
		expect(firstOpenMeal('2026-12-09', new Date(2026, 11, 9, 20, 30))).toBeNull();
	});
});
