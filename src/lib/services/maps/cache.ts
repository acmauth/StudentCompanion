import { getCached, setCached } from '$services/storage/cache/cache';

// Building / room / GIS data changes rarely, so it is kept for a day.
export const MAP_CACHE_LIFETIME = 24 * 60 * 60; // seconds

// Bump a key's version when the shape of what is stored under it changes.
export const MAP_CACHE_KEYS = {
    buildings: 'maps_buildings_v1',
    rooms: 'maps_rooms_v1',
    gisIndex: 'maps_gis_index_v1'
} as const;

// Concurrent callers (e.g. the launch preflight and the maps page) share one request per key.
const inFlight = new Map<string, Promise<unknown>>();

/**
 * Serve `key` from the persistent cache while it is younger than MAP_CACHE_LIFETIME, otherwise fetch it.
 * A fresh response is only stored if the fetch succeeded AND `isValid` accepts it, so a failing or
 * degraded API never overwrites good data. If the refresh fails, the previous (expired) copy is served
 * when there is one; with nothing cached, the error is thrown.
 */
export async function cachedMapFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    isValid: (value: T) => boolean,
    options: { forceFresh?: boolean } = {}
): Promise<T> {
    const cached = await getCached<T>(key);
    const usable = cached.exists && cached.value != null && isValid(cached.value);
    if (usable && !cached.expired && !options.forceFresh) return cached.value as T;

    let request = inFlight.get(key) as Promise<T> | undefined;
    if (!request) {
        request = (async () => {
            const fresh = await fetcher();
            if (!isValid(fresh)) throw new Error(`[maps cache] Rejected invalid response for ${key}`);
            await setCached(key, fresh, MAP_CACHE_LIFETIME);
            return fresh;
        })().finally(() => inFlight.delete(key));
        inFlight.set(key, request);
    }

    try {
        return await request;
    } catch (error) {
        if (usable) {
            console.warn(`[maps cache] Refresh failed, serving stale ${key}:`, error);
            return cached.value as T;
        }
        throw error;
    }
}
