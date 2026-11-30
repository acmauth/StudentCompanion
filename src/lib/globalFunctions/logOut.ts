import Dexie from "dexie";
import { Browser } from '@capacitor/browser'; 
import { resetPersistedStores } from "$src/routes/persistedStoreDeclarations.js";
import { userTokens } from "$stores/credentials.store";
import { goto } from "$app/navigation";

// Do we wanna log out? Let's clear our path
export async function invalidateAuth(){
    let x = "https://oauth2.it.auth.gr/auth/realms/universis/protocol/openid-connect/logout" //?id_token_hint=" + get(loginStore).id_token;
    // resetPersistedStores() clears the device-wide stores (the login tokens
    // and the login form) and detaches the per-user ones, but it keeps their
    // stored values: the same account recovers its own context on the next
    // login, and another account never sees it. localStorage is cleared for
    // app-level caches as before.
    await resetPersistedStores();
    // The e-learning and universis session tokens are only useful while the
    // user is logged in, so they are not kept.
    await userTokens.reset(true);
    localStorage.clear();
    Dexie.delete('cachedData');
    await Browser.open({ url: x });
}

// Log out function - exported for use in other components
export async function logOut() {
    await invalidateAuth();
    console.log("[src/lib/globalFunctions/logOut.ts] Navigating to login");
    await goto('/login');
}