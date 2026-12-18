import * as authApi from "./functions";
import type { BuildingInfo, Rooms, Department } from "./types";
import Fuse from "fuse.js";
import { registerPlugin } from '@capacitor/core';
import appConfig from "$src/app.config";
import { gisKeysForRoom, getAllSpaceIds } from "./gis";
import { cachedMapFetch, MAP_CACHE_KEYS } from "./cache";
// Register the custom AppLauncher plugin 
const AppLauncherPlugin = registerPlugin('AppLauncherPlugin');


export type RoomWithBuilding = Rooms["rooms"][number] & { authBldId: string; hasGis?: boolean; X?: number; Y?:number };

export async function fetchBuildings(): Promise<BuildingInfo[]> {
    const { buildings } = await authApi.getBuildings();
    return buildings.filter(b => b.authBldId != null && b.gisBldId != null).sort((a, b) => (a.name?? '').localeCompare(b.name ?? ''));
}

export async function fetchDepartments(): Promise<Department[]> {
	const units = (await authApi.getUnits()).units;

	return Object.keys(units)
		.map(key => {
			const u = units[key];
			return {
				unitID: key,
				name: u.name,
				nameEn: u.nameEn,
				adminUnitIdFormatted: u.adminUnitIdFormatted,
				parentDomain: u.parentDomain,
				childrenDomains: u.childrenDomains
			} as Department;
		})
		.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
}

async function fetchAllRooms(): Promise<Record<string, Rooms["rooms"]>> {
    const response = await fetch(appConfig.map.aristomate_ws_ext_buildings_endpoint)
    if (!response.ok){
        throw new Error(`Error fetching rooms: ${response.statusText}`);
    } else {
		const responseObject: Record<string, Rooms["rooms"]> = await response.json()
        return responseObject;
    }
}

const isValidRooms = (data: Record<string, Rooms["rooms"]>) =>
    !!data && typeof data === 'object' && !Array.isArray(data) &&
    Object.keys(data).length > 0 && Object.values(data).every(Array.isArray);

/** Rooms of every building keyed by pykaBldId, cached for 24h (see ./cache). */
export async function fetchRoomsForBuildings(buildingIds?: Set<string>, options?: { forceFresh?: boolean }): Promise<Record<string, Rooms["rooms"]>> {
    return cachedMapFetch(MAP_CACHE_KEYS.rooms, fetchAllRooms, isValidRooms, options);
}

/**
 * Warm the 24h map caches (buildings, rooms, GIS room index) in the background, e.g. at app launch.
 * Each entry only hits the network when its cached copy has expired; failures are logged and never cached.
 */
export async function warmMapsCache(): Promise<void> {
    const results = await Promise.allSettled([
        authApi.getBuildings(),
        fetchRoomsForBuildings(),
        getAllSpaceIds()
    ]);
    results.forEach((r, i) => {
        if (r.status === 'rejected') console.warn(`[maps cache] Warm-up step ${i} failed:`, r.reason);
    });
}

export function flattenRooms(roomsByBuilding: Record<string, Rooms["rooms"]>): RoomWithBuilding[] {
    const flat = Object.entries(roomsByBuilding).flatMap(([authBldId, rooms]) =>
        rooms.map(room => ({ ...room, authBldId }))
    );
    return [...new Map(flat.map(r => [`${r.roomId},${r.roomName}`, r])).values()];
}

export function createRoomSearch(rooms: RoomWithBuilding[]): Fuse<RoomWithBuilding> {
    return new Fuse(rooms, { 
		keys: ["roomName"],
		ignoreDiacritics: true,
		threshold: 0.4
	});
}

export function createDeptSearch(departments: Department[]): Fuse<Department> {
    return new Fuse(departments, { 
		keys: ["name", "nameEn"],
		ignoreDiacritics: true,
		threshold: 0.4
	});
}

export function createBuildingSearch(buildings: BuildingInfo[]): Fuse<BuildingInfo>{
	return new Fuse(buildings, {
		keys: ["name"],
		ignoreDiacritics: true,
		threshold: 0.4
	})
}

export function markRoomsWithGis(rooms: RoomWithBuilding[], gisKeys: Set<string>): RoomWithBuilding[] {
    return rooms.map(room => ({ ...room, hasGis: gisKeysForRoom(room).some(k => gisKeys.has(k)) }));
}

export async function fetchAvailableBuildings(selectedDepartment: Department|undefined): Promise<BuildingInfo[]> {
	if (!selectedDepartment) return (await authApi.getBuildings()).buildings;
	return (await authApi.getUnitBuildings(selectedDepartment.unitID)).buildings.sort((a, b) => (a.name?? '').localeCompare(b.name ?? ''));
}

