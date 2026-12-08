export const meals = ['breakfast', 'lunch', 'dinner'] as const;
export type Meal = (typeof meals)[number];
export type Hours = readonly [number, number];
export const regularHours: Record<Meal, Hours> = {
	breakfast: [510, 630],
	lunch: [750, 990],
	dinner: [1080, 1260]
};
export const timeRange = /(\d{1,2})[:.](\d{2})\s*[–—-]\s*(\d{1,2})[:.](\d{2})/;

const campusClock = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit',
	hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

export function campusTime(now = new Date()) {
	const parts = Object.fromEntries(campusClock.formatToParts(now).map(({ type, value }) => [type, value]));
	return { day: `${parts.year}-${parts.month}-${parts.day}`, minute: +parts.hour * 60 + +parts.minute };
}

export function bookingDays(today: string): string[] {
	const date = new Date(today + 'T12:00:00Z');
	return Array.from({ length: 8 }, () => {
		const day = date.toISOString().slice(0, 10);
		date.setUTCDate(date.getUTCDate() + 1);
		return day;
	});
}

export function dayLabel(day: string, locale: string, options: Intl.DateTimeFormatOptions) {
	return new Date(day + 'T12:00:00Z').toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
}

export function hourLabel(minutes: number) {
	return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function serviceHours(meal: Meal, text = ''): Hours {
	const match = timeRange.exec(text);
	if (match) {
		const start = +match[1] * 60 + +match[2];
		const end = +match[3] * 60 + +match[4];
		if (+match[2] < 60 && +match[4] < 60 && start < end && end <= 1440) return [start, end];
	}
	return regularHours[meal];
}

export function arrivalTimes(day: string, hours: Hours, clock: ReturnType<typeof campusTime>) {
	if (!bookingDays(clock.day).includes(day)) return [];
	const times: number[] = [];
	for (let minute = Math.ceil(hours[0] / 60) * 60; minute < hours[1]; minute += 60) {
		if (day > clock.day || minute > clock.minute) times.push(minute);
	}
	return times;
}
