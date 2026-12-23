import { getCached, setCached } from '$services/storage/cache/cache';

export const MAP_CACHE_LIFETIME = 24 * 60 * 60; // seconds
export const MAP_CACHE_KEYS = {
    buildings: 'maps_buildings_v1',
    rooms: 'maps_rooms_v1',
    gisIndex: 'maps_gis_index_v1'
} as const;

// Semaphores :)
const inFlightRequests = new Map<string, Promise<unknown>>();


export async function cachedMapFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    isValid: (value: T) => boolean,
    options: { forceFresh?: boolean } = {}
): Promise<T> {
    const cached = await getCached<T>(key);
    const usable = cached.exists && cached.value != null && isValid(cached.value);
    if (usable && !cached.expired && !options.forceFresh) return cached.value as T;

    let request = inFlightRequests.get(key) as Promise<T> | undefined;
    if (!request) {
        request = (async () => {
            const fresh = await fetcher();
            if (!isValid(fresh)) throw new Error(`[maps cache] Rejected invalid response for ${key}`);
            await setCached(key, fresh, MAP_CACHE_LIFETIME);
            return fresh;
        })().finally(() => inFlightRequests.delete(key));
        inFlightRequests.set(key, request);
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
