<script lang="ts">
    import EventDetails from '$src/lib/faculty/calendar/event/EventDetails.svelte';
    import type { Event } from '$components/calendar/event/event';

    export let isOpen: boolean;
    export let event: Event;
    export let onClose: () => void;

    let tmpEvent: Event = JSON.parse(JSON.stringify(event));
    let lastEventId: number | undefined = event?.id;

    // When the parent passes a different event, clone it into tmpEvent.
    // This triggers the {#key} block to recreate EventDetails with fresh ion-datetime elements.
    $: if (event && event.id !== lastEventId) {
        lastEventId = event.id;
        tmpEvent = JSON.parse(JSON.stringify(event));
    }

    function handleModalPresent() {
        tmpEvent = JSON.parse(JSON.stringify(event));
        lastEventId = event?.id;
    }

    function handleBreakpointChange(e: CustomEvent) {
        isOpen = e.detail.breakpoint !== 0;
        if (!isOpen) {
            onClose();
        }
    }

    function handleModalDismiss() {
        isOpen = false;
        onClose();
    }
</script>

<ion-modal 
    is-open={isOpen} 
    initial-breakpoint={0.5} 
    breakpoints={[0, 0.5, 1]} 
    on:ionBreakpointDidChange={handleBreakpointChange}
    on:ionModalDidDismiss={handleModalDismiss}
    on:ionModalWillPresent={handleModalPresent}
    keep-contents-mounted
>
    {#key tmpEvent?.id}
        <EventDetails bind:copyEvent={tmpEvent} />
    {/key}
</ion-modal>

<style>
    ion-modal::part(handle) {
        top: 8px;
    }
</style>