import CapacitorPersistedStore from '$services/storage/persisted/CapacitorPersistedStore';
import type { Reservation } from './types';

// Kept on the device so the pass can be shown at the entrance without a connection.
// The server stays the source of truth: syncReservations() replaces this copy.
export const reservations = new CapacitorPersistedStore<Reservation[]>([], 'mealReservations');
