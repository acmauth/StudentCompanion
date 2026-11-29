<script lang="ts">
  // TODO faculty: /pages/faculty/calendar is not implemented yet (tab commented out in faculty/+layout.svelte)
    import type { Event } from '$components/calendar/event/event';
    import { getLocale } from '$methods/i18n';
    import { calendarOutline } from 'ionicons/icons';
    import { goto } from '$app/navigation';

    export let event: Event;
</script>

<div class="event-card ion-activatable" data-type={event.type} aria-hidden="true" 
  on:click={() => { goto(`/pages/faculty/calendar?showEventId=${encodeURIComponent(event.id)}&eventDate=${encodeURIComponent((new Date(event.slot.start)).toISOString())}`); }}>
  <div class="row-header">
    <div class="left-col">
      <div class="icon-wrapper">
        <ion-icon icon={calendarOutline}></ion-icon>
      </div>

      <div class="event-details">
        <span class="event-name">
          {event.title}
        </span>

        <span class="time">
          {new Date(event.slot.start).toLocaleString(getLocale())}
        </span>

        {#if event.location}
          <span class="location">
            {event.location}
          </span>
        {/if}
      </div>
      <ion-ripple-effect></ion-ripple-effect>
    </div>
  </div>
</div>

<style>
  .event-card {
    display: flex;
    flex-direction: column;
    width: 100%;
  }

  .row-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .left-col {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
  }

  .icon-wrapper {
    background: rgba(var(--ion-color-primary-rgb), 0.12);
    color: var(--ion-color-primary);
    border-radius: 10px;
    width: 36px;
    height: 36px;
    box-sizing: border-box;
    padding: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    flex-shrink: 0;
  }

  .event-details {
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow: hidden;
    min-width: 0;
  }

  .event-name {
    font-weight: 600;
    font-size: 0.95rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--ion-text-color);
  }

  .time, .location {
    font-size: 0.75rem;
    color: var(--ion-color-medium);
  }
</style>