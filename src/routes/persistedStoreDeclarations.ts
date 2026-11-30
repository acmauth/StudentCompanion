import type CapacitorPersistedStore from "$lib/storage/capacitorPersistedStore";
import { jwtDecode } from "jwt-decode";
import { get } from "svelte/store";
import { toggles } from "./notifications/notificationToggles";
import { dismissedItems } from "$components/recents/dismissedItems";
import { EventStore } from "$components/calendar/event/EventStore";
import { qrStore } from "$components/wallet/qrStore";
import { userCreds, userTokens } from "$stores/credentials.store";
import { scheduledNotifications } from "$lib/calendarNotifications/notificationsStore";
import { loginStore } from "$src/lib/authentication/loginStore";
import { webmailLoggedIn } from "$components/webmailLogin/userCredsFlagStore";
import { darkMode } from "$src/lib/globalFunctions/darkMode";
import { avatarStore } from "$stores/avatar.store";

const persistedStores: CapacitorPersistedStore<any>[] = [
    darkMode,
    toggles,
    userCreds,
    dismissedItems,
    scheduledNotifications,
    EventStore,
    qrStore,
    userTokens,
    webmailLoggedIn,
    loginStore,
    avatarStore,
    // Add new stores here
];

/**
 * The user id that scopes per-user storage, taken from the "sub" claim of the
 * Keycloak token persisted in loginStore. Empty when nobody is logged in, which
 * keeps the plain (unnamespaced) keys for the pre-login stores and for the
 * startup of an existing install.
 * @returns The user id, or "" when the session has no usable token.
 */
export function currentUserScope(): string {
    try {
        const { access_token, id_token } = get(loginStore);
        const token = access_token || id_token;
        if (!token) {
            return "";
        }
        const claims = jwtDecode<Record<string, string>>(token);
        return claims.sub ?? "";
    } catch {
        return "";
    }
}

export async function loadPersistedStores() {
    console.log('Loading persisted stores');
    // Device-wide stores first: loginStore holds the tokens that resolve the
    // scope, and reading them from Preferences only happens inside its own
    // loadFromStorage(). Resolving the scope before that load reports an empty
    // user id on every cold start, which is what left the stores unnamespaced
    // after a re-login.
    await Promise.all(
        persistedStores.filter(store => !store.isUserScoped).map(store => store.loadFromStorage())
    );
    const scope = currentUserScope();
    const userScopedStores = persistedStores.filter(store => store.isUserScoped);
    userScopedStores.forEach(store => store.setScope(scope));
    await Promise.all(userScopedStores.map(store => store.loadFromStorage()));
}

/**
 * Applies the scope of the user who just logged in, without reloading the app.
 * Login completes through a client-side navigation, so the startup routine in
 * the root page never runs again for that session.
 */
export async function applyUserScope() {
    const scope = currentUserScope();
    const userScopedStores = persistedStores.filter(store => store.isUserScoped);
    userScopedStores.forEach(store => store.setScope(scope));
    await Promise.all(userScopedStores.map(store => store.loadFromStorage()));
}

export async function resetPersistedStores() {
    console.log('Resetting persisted stores');
    await Promise.all(persistedStores.map(store => store.reset()));
}
