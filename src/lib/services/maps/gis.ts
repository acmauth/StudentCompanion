import appConfig from '$src/app.config';
import { cachedMapFetch, MAP_CACHE_KEYS } from './cache';

/*
 * Interior-space GIS backed by the AUTH classrooms GeoServer (workspace `auth_floorplans`, no auth).
 *
 * Server layout:
 *  - WFS  `auth_floorplans:{building}_{floor}_rooms`  room polygons, one layer per building floor
 *  - WMS  `auth_floorplans:{building}_{floor}`        raster floorplan for the same floor
 *
 * Room attributes: room_id (per-layer serial, NOT the app roomId), name, name_en, confidence,
 * building_folder, floor_code, center_lon, center_lat.
 *
 * Since there is no shared room id, rooms are matched on (building, floor, room code):
 *  - building: the app's authBldId (the pykaBldId), which corresponds to `building_folder`
 *  - floor:    3rd segment of the app roomId (e.g. O01); mezzanine rooms (4th segment "1") live in `{floor}_P` layers
 *  - code:     last segment of the app roomId (e.g. A01); on the GIS side, the trailing code in `name` / `name_en`
 */

const BASE_URL = appConfig.map.gis_endpoint; // .../geoserver/auth_floorplans/ows
const WORKSPACE = 'auth_floorplans';
const NS_URI = 'http://auth_floorplans';

// pykaBldId -> GIS building_folder, for buildings whose ids differ between the two systems.
// Empty while every known building matches 1:1; add entries here if a building's rooms never match.
const BUILDING_ALIASES: Record<string, string> = {};

// --- Minimal GeoJSON types ---

type Position = number[];
type Geometry = { type: string; coordinates: any };
export type RoomProperties = {
    room_id: number;
    name: string | null;
    name_en: string | null;
    confidence: string | null;
    building_folder: string;
    floor_code: string;
    center_lon: number | null;
    center_lat: number | null;
};
export type GisFeature<P = RoomProperties> = { type: 'Feature'; id?: string; geometry: Geometry | null; properties: P };
type GisFeatureCollection<P = RoomProperties> = { type: 'FeatureCollection'; features: GisFeature<P>[] };

export type GisRoomRef = { roomId: string; authBldId: string };

// --- Key normalisation ---

// Greek capitals that look like Latin ones; both datasets mix them (e.g. "Α01" vs "A01", "Ο05" vs "O05").
const GREEK_TO_LATIN: Record<string, string> = {
    'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K',
    'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X'
};
const latinize = (s: string) => s.toUpperCase().replace(/[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ]/g, c => GREEK_TO_LATIN[c]);

const makeKey = (building: string, floor: string, code: string) =>
    `${building.toLowerCase()}|${latinize(floor)}|${latinize(code)}`;

const gisBuilding = (authBldId: string) => BUILDING_ALIASES[authBldId] ?? authBldId;

const ROOM_CODE_RE = /([A-ZΑ-Ω])\s*-?\s*(\d{2,3})\s*$/;

function featureCode(p: Pick<RoomProperties, 'name' | 'name_en'>): string | null {
    for (const s of [p.name, p.name_en]) {
        const m = (s ?? '').trim().match(ROOM_CODE_RE);
        if (m) return m[1] + m[2];
    }
    return null;
}

function featureKey(p: RoomProperties): string | null {
    const code = featureCode(p);
    return code && p.building_folder && p.floor_code ? makeKey(p.building_folder, p.floor_code, code) : null;
}

/** Candidate (layer floor, key) pairs for an app room, in lookup order. */
function roomCandidates(room: GisRoomRef): { floor: string; key: string }[] {
    const parts = room.roomId.split('-');
    if (parts.length < 5) return [];
    const floor = latinize(parts[2]);
    const code = parts[parts.length - 1];
    const building = gisBuilding(room.authBldId);
    const floors = parts[3] === '1' ? [`${floor}_P`, floor] : [floor];
    return floors.map(f => ({ floor: f, key: makeKey(building, f, code) }));
}

/** GIS match key for an app room, as contained in the set returned by getAllSpaceIds(). */
export function gisKeysForRoom(room: GisRoomRef): string[] {
    return roomCandidates(room).map(c => c.key);
}

// --- Coordinate offset to align vectors with base map ---
// The GeoServer vectors share coordinates with its raster floorplans (which cannot be shifted), so no offset is applied.
// Kept as a hook in case the whole dataset turns out to be misaligned with the base map.
const OFFSET = { x: 0, y: 0 };
const DEG_LAT = 1 / 111320;
const DEG_LNG = 1 / (111320 * Math.cos(40.63 * Math.PI / 180));

function offsetCoords(coords: any): any {
    if (typeof coords[0] === 'number') {
        return [coords[0] + OFFSET.x * DEG_LNG, coords[1] + OFFSET.y * DEG_LAT];
    }
    return coords.map(offsetCoords);
}

export function offsetGeoJSON(geojson: any): any {
    if (!geojson || (OFFSET.x === 0 && OFFSET.y === 0)) return geojson;
    if (geojson.type === 'FeatureCollection') {
        return { ...geojson, features: geojson.features.map(offsetGeoJSON) };
    }
    if (geojson.type === 'Feature') {
        return geojson.geometry
            ? { ...geojson, geometry: { ...geojson.geometry, coordinates: offsetCoords(geojson.geometry.coordinates) } }
            : geojson;
    }
    if (geojson.coordinates) {
        return { ...geojson, coordinates: offsetCoords(geojson.coordinates) };
    }
    return geojson;
}

// --- WFS access ---

const layerName = (building: string, floor: string) => `${building}_${floor}_rooms`;
const PROPS_NO_GEOM = ['room_id', 'name', 'name_en', 'confidence', 'building_folder', 'floor_code', 'center_lon', 'center_lat'];

async function wfsGet<P = RoomProperties>(params: Record<string, string>): Promise<GisFeatureCollection<P>> {
    const qs = new URLSearchParams({
        service: 'WFS', version: '2.0.0', request: 'GetFeature',
        outputFormat: 'application/json', srsName: 'EPSG:4326',
        ...params
    });
    const res = await fetch(`${BASE_URL}?${qs}`);
    if (!res.ok) throw new Error(`GIS WFS request failed: ${res.status}`);
    return res.json();
}

let layerListPromise: Promise<string[]> | null = null;

/** Local names of all room layers (e.g. "10a_O01_rooms"). Cached for the session. */
function getRoomLayers(): Promise<string[]> {
    layerListPromise ??= (async () => {
        const qs = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'DescribeFeatureType', outputFormat: 'application/json' });
        const res = await fetch(`${BASE_URL}?${qs}`);
        if (!res.ok) throw new Error(`GIS layer listing failed: ${res.status}`);
        const json: { featureTypes: { typeName: string }[] } = await res.json();
        return json.featureTypes.map(t => t.typeName).filter(n => n.endsWith('_rooms'));
    })().catch(e => { layerListPromise = null; throw e; });
    return layerListPromise;
}

/** Lenient lookup of a layer name: some layers use "_P" vs "_p", or Greek letters (e.g. "15a_Υ01_rooms"). */
async function resolveLayer(building: string, floor: string): Promise<string | null> {
    const wanted = latinize(layerName(building, floor));
    return (await getRoomLayers()).find(l => latinize(l) === wanted) ?? null;
}

const floorCache = new Map<string, Promise<GisFeatureCollection>>();

/** All rooms (with geometry) of one floor layer. Floors are small (~10 rooms), so they are fetched whole and cached. */
function getFloorRooms(layer: string): Promise<GisFeatureCollection> {
    let p = floorCache.get(layer);
    if (!p) {
        p = wfsGet({ typeNames: `${WORKSPACE}:${layer}` });
        p.catch(() => floorCache.delete(layer));
        floorCache.set(layer, p);
    }
    return p;
}

// --- Active functions ---

/**
 * Match keys (see gisKeysForRoom) of every room present in the GIS, cached for 24h (see ./cache).
 * An empty index is treated as a failed fetch, so it is never cached over a good one.
 */
export async function getAllSpaceIds(options?: { forceFresh?: boolean }): Promise<Set<string>> {
    const keys = await cachedMapFetch(
        MAP_CACHE_KEYS.gisIndex,
        fetchGisIndex,
        (k: string[]) => Array.isArray(k) && k.length > 0,
        options
    );
    return new Set(keys);
}

/** Fetched in a single WFS POST with one <Query> per floor layer, without geometry (~5 s server-side). */
async function fetchGisIndex(): Promise<string[]> {
    const layers = await getRoomLayers();
    const props = PROPS_NO_GEOM.map(p => `<wfs:PropertyName>${p}</wfs:PropertyName>`).join('');
    const queries = layers.map(l => `<wfs:Query typeNames="${WORKSPACE}:${l}">${props}</wfs:Query>`).join('');
    const body = `<wfs:GetFeature service="WFS" version="2.0.0" outputFormat="application/json" ` +
        `xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:${WORKSPACE}="${NS_URI}">${queries}</wfs:GetFeature>`;

    const res = await fetch(BASE_URL, { method: 'POST', headers: { 'Content-Type': 'text/xml' }, body });
    if (!res.ok) throw new Error(`GIS WFS request failed: ${res.status}`);
    const fc: GisFeatureCollection = await res.json();

    const keys = new Set<string>();
    for (const f of fc.features) {
        const k = featureKey(f.properties);
        if (k) keys.add(k);
    }
    return [...keys];
}

/** The GIS room feature (with polygon geometry) for an app room, or null if it is not mapped. */
export async function getSpaceById(room: GisRoomRef): Promise<GisFeature | null> {
    const building = gisBuilding(room.authBldId);
    for (const { floor, key } of roomCandidates(room)) {
        const layer = await resolveLayer(building, floor);
        if (!layer) continue;
        const fc = await getFloorRooms(layer);
        const match = fc.features.find(f => featureKey(f.properties) === key);
        if (match) return match;
    }
    return null;
}

/** Polygon and centre point of an app room, as GeoJSON features. */
export async function getSpaceGeometry(room: GisRoomRef) {
    const feature = await getSpaceById(room);
    if (!feature) return { point: null, polygon: null };
    const { center_lon, center_lat } = feature.properties;
    const point: GisFeature | null = center_lon != null && center_lat != null
        ? { type: 'Feature', geometry: { type: 'Point', coordinates: [center_lon, center_lat] as Position }, properties: feature.properties }
        : null;
    return { point, polygon: feature.geometry ? feature : null };
}

export type FloorPlan = { url: string; layers: string };

/** WMS raster floorplan of the floor an app room is on (replaces the old vector floor-lines layer). */
export async function getFloorDesign(room: GisRoomRef): Promise<FloorPlan | null> {
    const building = gisBuilding(room.authBldId);
    for (const { floor } of roomCandidates(room)) {
        const layer = await resolveLayer(building, floor);
        if (layer) return { url: BASE_URL, layers: `${WORKSPACE}:${layer.replace(/_rooms$/, '')}` };
    }
    return null;
}

// --- Unused (may be useful later) ---

/* unused */ export async function getFloorPolygons(building: string, floor: string) {
    const layer = await resolveLayer(building, floor);
    return layer ? getFloorRooms(layer) : { type: 'FeatureCollection', features: [] } as GisFeatureCollection;
}

/* unused */ export async function getUniqueBuildings(): Promise<string[]> {
    return [...new Set((await getRoomLayers()).map(l => l.split('_')[0]))].sort();
}

/* unused */ export async function getUniqueFloors(building: string): Promise<string[]> {
    const prefix = `${building.toLowerCase()}_`;
    return (await getRoomLayers())
        .filter(l => l.toLowerCase().startsWith(prefix))
        .map(l => l.slice(prefix.length).replace(/_rooms$/, ''));
}

/* unused */ export async function fuzzySearchByName(building: string, floor: string, term: string) {
    const layer = await resolveLayer(building, floor);
    if (!layer) return { type: 'FeatureCollection', features: [] } as GisFeatureCollection;
    const t = term.replace(/'/g, "''");
    return wfsGet({ typeNames: `${WORKSPACE}:${layer}`, CQL_FILTER: `name ILIKE '%${t}%' OR name_en ILIKE '%${t}%'` });
}
