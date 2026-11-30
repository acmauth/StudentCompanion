<script lang="ts">
    import { gatherNotifications } from "$src/lib/faculty/notifications/notifications";
    import RecentsDisplay from "$src/lib/faculty/recents/RecentsCard.svelte";
    import type { RecentItem } from "$src/lib/faculty/recents/types";
	import { EventStore } from '$components/calendar/event/eventStore';    
	import type { Event } from '$components/calendar/event/event';
	import { getNextOccurrence } from '$components/calendar/calendarFunctions';

    export let maxCards = 6;

    const RECENT_ITEMS_CACHE_KEY = "faculty_recentItems";

    function cacheRecentItems(recentItems: RecentItem[]) {
        localStorage.setItem(RECENT_ITEMS_CACHE_KEY, JSON.stringify(recentItems));
    }

    function getCachedRecentItems(): RecentItem[] {
        const cachedItems = localStorage.getItem(RECENT_ITEMS_CACHE_KEY);
        return cachedItems ? JSON.parse(cachedItems) : [];
    }

    $: upcomingEvents = $EventStore
		.map((event: Event) => {
			const occurrence = getNextOccurrence(event, new Date());
			return occurrence ? { ...event, slot: occurrence } : null;
		})
		.filter((event: Event | null): event is Event => event !== null)
		.sort((a: Event, b: Event) => new Date(a.slot.start).getTime() - new Date(b.slot.start).getTime())
		.slice(0, 6);

    async function gatherRecentItems(): Promise<RecentItem[]> {
        const notifications = await gatherNotifications({ days: 7 });
        const recentEvents = upcomingEvents;

        const recentItems: RecentItem[] = [
            ...recentEvents.map((event: Event): RecentItem => ({
                type: "recentEvent",
                content: event,
                id: event.id
            })),
            ...notifications.map((notification: any): RecentItem => ({
                type: "notification",
                content: notification,
                id: notification.id
            }))
        ];

        console.log("Recent Items:", recentItems);

        cacheRecentItems(recentItems);
        return recentItems;
    }

    const recentItemsFromCache = getCachedRecentItems();
</script>

{#await gatherRecentItems()}
    <RecentsDisplay recentItems={recentItemsFromCache} {maxCards} />
{:then recentItemsList}
    <RecentsDisplay recentItems={recentItemsList} {maxCards} />
{/await}
