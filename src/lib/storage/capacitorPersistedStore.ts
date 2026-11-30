import { Preferences } from '@capacitor/preferences';
import { writable, get, type Writable } from 'svelte/store';
import { persisted } from 'svelte-persisted-store';
import type { GetResult } from '@capacitor/preferences';

/**
 * Represents a persisted store that uses Capacitor's Preferences API for storage.
 * @template T - The type of the store value.
 */
class CapacitorPersistedStore<T> {
    protected store: Writable<T>;
    protected key: string;
    private initial_value: T;
    /** Whether the stored value belongs to a specific user, allowing multiple users to keep separate contexts. */
    private user_scoped: boolean;
    /** The user id the store is currently namespaced under, empty until a user is resolved at startup. */
    private user_id: string;
    /** Detaches the Preferences writer of the currently mounted store. */
    private unsubscribe: (() => void) | null = null;
    /** False while the store is detached from storage, i.e. between logout and the next login. */
    private active = true;

    /**
     * Creates a new instance of CapacitorPersistedStore.
     * @param initialValue - The initial value of the store.
     * @param key - The key used for storing the value in Capacitor's Preferences.
     * @param userScoped - When true (default) the value is stored per user, so switching accounts keeps each user's context. Pass false for device-wide settings such as theme or language.
     */
    constructor(initialValue: T, key: string, userScoped = true) {
        this.key = key;
        this.initial_value = initialValue;
        this.user_scoped = userScoped;
        this.user_id = "";
        this.store = persisted("capPeristedWorkaround_" + this.namespacedKey(), initialValue);
    }

    /**
     * Whether the value is stored per user. Device-wide stores keep the plain
     * key, and are the only ones a logout still clears.
     */
    public get isUserScoped(): boolean {
        return this.user_scoped;
    }

    /**
     * The key the value is stored under: "<key>__<user id>" for user-scoped
     * stores once a user is resolved, otherwise the plain key.
     */
    private namespacedKey(): string {
        return this.user_scoped && this.user_id ? this.key + "__" + this.user_id : this.key;
    }

    /**
     * Mounts a fresh store bound to `key`, dropping the writer of the previous
     * one. The Preferences writer is attached afterwards with persistTo(), so
     * reading storage never races with a write of the initial value.
     * @param key - The key the mounted store belongs to.
     */
    private mount(key: string) {
        this.unsubscribe?.();
        this.unsubscribe = null;
        this.store = persisted("capPeristedWorkaround_" + key, this.initial_value);
    }

    /**
     * Writes every later change of the mounted store to Capacitor's Preferences.
     * @param key - The key the mounted store belongs to.
     */
    private persistTo(key: string) {
        this.active = true;
        this.unsubscribe?.();
        this.unsubscribe = this.store.subscribe((value) => {
            Preferences.set({ key, value: JSON.stringify(value) });
        });
    }

    /**
     * Namespaces the store under a user id. Meant for the startup routine,
     * before loadFromStorage(), so the store recovers that user's context.
     * A no-op for stores that were created with userScoped=false.
     * @param userId - The id of the user whose context should be recovered.
     */
    public setScope(userId: string) {
        if (!this.user_scoped || userId === this.user_id) {
            return;
        }
        this.user_id = userId;
        // Rebuild the persisted store under the namespaced key, no subscription
        // is active yet at startup time.
        this.mount(this.namespacedKey());
    }

    /**
     * Clears the in-memory value and detaches the store from storage.
     *
     * A user-scoped store keeps its stored value, so the same user recovers
     * their own context when they log back in, while a different account never
     * sees it. Device-wide stores (theme, language, the login tokens) have no
     * user to return to, so their key is removed.
     * @param forgetStoredValue - Also remove the value of a user-scoped store.
     * Meant for session data, such as the e-learning and universis tokens, that
     * is useless and should not linger once the user has logged out.
     */
    public async reset(forgetStoredValue = false) {
        const key = this.namespacedKey();
        this.unsubscribe?.();
        this.unsubscribe = null;
        this.active = false;
        this.user_id = "";
        // Plain writable until the next login resolves a scope, so no write can
        // land in the namespace of the user who just logged out.
        this.store = writable(this.initial_value);
        if (!this.user_scoped || forgetStoredValue) {
            await Preferences.remove({ key });
            await Preferences.remove({ key: this.key });
        }
    }

    /**
     * Loads the stored value from Capacitor's Preferences and sets it as the current value of the store.
     */
    public async loadFromStorage() {
        const key = this.namespacedKey();
        this.mount(key);
        let storedValue = await this.getStoredValue(key);
        if (storedValue === null && this.user_id) {
            // Migration: an install that predates per-user storage kept its
            // value under the plain key. Adopt it into this user's namespace
            // so existing data is not lost on first launch after the update.
            storedValue = await this.getStoredValue(this.key);
            if (storedValue !== null) {
                await Preferences.set({ key, value: JSON.stringify(storedValue) });
                // The value belongs to this user now. Dropping the legacy key
                // stops the next account from adopting it through the same
                // migration.
                await Preferences.remove({ key: this.key });
            }
        }
        if (storedValue !== null) {
            this.store.set(storedValue);
        }
        this.persistTo(key);
    }

    /**
     * Retrieves the stored value from Capacitor's Preferences.
     * @param key - The key used for storing the value.
     * @returns A promise that resolves to the stored value, or null if it doesn't exist.
     */
    protected async getStoredValue(key: string): Promise<Awaited<T> | null> {
        const result: GetResult = await Preferences.get({ key });
        return result.value !== null ? JSON.parse(result.value) : null;
    }

    /**
     * Subscribes to changes in the store.
     * @param run - The function to be called when the store value changes.
     * @returns A function that can be called to unsubscribe from the store.
     */
    public subscribe(run: (value: T) => void) {
        return this.store.subscribe(run);
    }

    /**
     * Sets the value of the store.
     * @param value - The new value of the store.
     */
    public set(value: T) {
        if (this.active) {
            Preferences.set({ key: this.namespacedKey(), value: JSON.stringify(value) });
        }
        this.store.set(value);
    }

    /**
     * Updates the value of the store using an updater function.
     * @param updater - A function that takes the current value of the store and returns a new value.
     */
    public update(updater: (value: T) => T) {
        this.store.update(updater);
        if (this.active) {
            const newValue = get(this.store);
            Preferences.set({ key: this.namespacedKey(), value: JSON.stringify(newValue) });
        }
    }
}

export default CapacitorPersistedStore;
