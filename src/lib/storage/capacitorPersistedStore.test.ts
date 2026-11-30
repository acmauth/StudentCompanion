import { describe, it, expect, vi, beforeEach } from 'vitest';

// In-memory stand-in for Capacitor Preferences, so the namespacing and the
// migration logic can be exercised without a device runtime.
const storage = new Map<string, string>();

vi.mock('@capacitor/preferences', () => ({
	Preferences: {
		get: vi.fn(async ({ key }: { key: string }) => ({ value: storage.has(key) ? storage.get(key)! : null })),
		set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
			storage.set(key, value);
		}),
		remove: vi.fn(async ({ key }: { key: string }) => {
			storage.delete(key);
		}),
		clear: vi.fn(async () => storage.clear())
	}
}));

// svelte-persisted-store writes to window.localStorage, which vitest's node
// environment does not provide; a plain writable passthrough is enough here
// because Capacitor Preferences is the storage under test.
vi.mock('svelte-persisted-store', async (importOriginal) => {
	const { writable } = await import('svelte/store');
	return {
		persisted: (_key: string, initialValue: unknown) => writable(initialValue)
	};
});

import { Preferences } from '@capacitor/preferences';
import CapacitorPersistedStore from './capacitorPersistedStore';

/** Reads the in-memory value of a store without keeping a subscription. */
function current<T>(store: CapacitorPersistedStore<T>): T {
	let value!: T;
	store.subscribe((v) => {
		value = v;
	})();
	return value;
}

describe('CapacitorPersistedStore user scoping', () => {
	beforeEach(() => {
		storage.clear();
		vi.clearAllMocks();
	});

	it('keeps the plain key when no user id is set', async () => {
		const store = new CapacitorPersistedStore<number>(0, 'counter');
		store.set(41);
		await store.loadFromStorage();
		expect(storage.get('counter')).toBe('41');
	});

	it('stores under "<key>__<user id>" once a scope is applied', async () => {
		const store = new CapacitorPersistedStore<number>(0, 'counter');
		store.setScope('user-A');
		store.set(7);
		expect(storage.get('counter__user-A')).toBe('7');
		expect(storage.has('counter')).toBe(false);
	});

	it('keeps two users in separate namespaces', async () => {
		const storeA = new CapacitorPersistedStore<number>(0, 'counter');
		storeA.setScope('user-A');
		storeA.set(1);

		const storeB = new CapacitorPersistedStore<number>(0, 'counter');
		storeB.setScope('user-B');
		storeB.set(2);

		await storeA.loadFromStorage();
		await storeB.loadFromStorage();
		expect(storage.get('counter__user-A')).toBe('1');
		expect(storage.get('counter__user-B')).toBe('2');
	});

	it('leaves device-wide stores unnamespaced even with a scope', () => {
		const store = new CapacitorPersistedStore<string>('el', 'lang', false);
		store.setScope('user-A');
		store.set('en');
		expect(storage.get('lang')).toBe('"en"');
		expect(storage.has('lang__user-A')).toBe(false);
	});

	it('reports whether a store is user scoped', () => {
		expect(new CapacitorPersistedStore<number>(0, 'counter').isUserScoped).toBe(true);
		expect(new CapacitorPersistedStore<number>(0, 'lang', false).isUserScoped).toBe(false);
	});

	it('adopts a pre-namespace value into the user namespace on first load', async () => {
		// Simulate an install updated from single-user storage.
		storage.set('counter', '3');

		const store = new CapacitorPersistedStore<number>(0, 'counter');
		store.setScope('user-A');
		await store.loadFromStorage();

		expect(storage.get('counter__user-A')).toBe('3');
		// The legacy value belongs to this user now, a second account must not
		// adopt it through the same migration.
		expect(storage.has('counter')).toBe(false);
		expect(current(store)).toBe(3);
	});

	it('does not overwrite the stored value while mounting', async () => {
		storage.set('counter__user-A', '4');

		const store = new CapacitorPersistedStore<number>(0, 'counter');
		store.setScope('user-A');
		await store.loadFromStorage();

		const writes = vi.mocked(Preferences.set).mock.calls.map(([arg]) => arg);
		expect(writes.some((arg) => arg.key === 'counter__user-A' && arg.value === '0')).toBe(false);
		expect(storage.get('counter__user-A')).toBe('4');
		expect(current(store)).toBe(4);
	});

	it('keeps a user-scoped value on reset, so it returns on the next login', async () => {
		storage.set('counter', '3');
		const store = new CapacitorPersistedStore<number>(0, 'counter');
		store.setScope('user-A');
		await store.loadFromStorage();
		store.set(9);

		await store.reset();

		// The logged-out user's data stays on disk, their session does not.
		expect(storage.get('counter__user-A')).toBe('9');
		expect(current(store)).toBe(0);
		// Nothing is written back into the namespace we just left.
		store.set(11);
		expect(storage.get('counter__user-A')).toBe('9');
		expect(storage.has('counter')).toBe(false);

		const sameUser = new CapacitorPersistedStore<number>(0, 'counter');
		sameUser.setScope('user-A');
		await sameUser.loadFromStorage();
		expect(current(sameUser)).toBe(9);

		const otherUser = new CapacitorPersistedStore<number>(0, 'counter');
		otherUser.setScope('user-B');
		await otherUser.loadFromStorage();
		expect(current(otherUser)).toBe(0);
	});

	it('removes a user-scoped value on reset only when asked to forget it', async () => {
		const store = new CapacitorPersistedStore<number>(0, 'counter');
		store.setScope('user-A');
		await store.loadFromStorage();
		store.set(5);

		await store.reset(true);

		expect(storage.has('counter__user-A')).toBe(false);
	});

	it('removes the stored value of a device-wide store on reset', async () => {
		const store = new CapacitorPersistedStore<string>('el', 'lang', false);
		await store.loadFromStorage();
		store.set('en');
		expect(storage.get('lang')).toBe('"en"');

		await store.reset();

		expect(storage.has('lang')).toBe(false);
		expect(current(store)).toBe('el');
	});
});
