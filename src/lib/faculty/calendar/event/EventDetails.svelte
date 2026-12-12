<script lang="ts">
import { addIcons } from 'ionicons';
import { timeOutline, flagOutline, locationOutline, personOutline, documentTextOutline, repeatOutline, notificationsOutline } from 'ionicons/icons';

addIcons({
    'time-outline': timeOutline,
    'flag-outline': flagOutline,
    'location-outline': locationOutline,
    'person-outline': personOutline,
    'document-text-outline': documentTextOutline,
    'repeat-outline': repeatOutline,
    'notifications-outline': notificationsOutline
});

import type {Event} from '$components/calendar/event/event';
import {EventRepeatType, getEventTypeValue, getEventRepeatTypeValue } from '$components/calendar/event/event';
import { t, getLocale } from "$methods/i18n";

export let copyEvent: Event;

$: if (copyEvent.repeat !== EventRepeatType.NEVER) {
    copyEvent.repeatInterval = parseInt(String(copyEvent.repeatInterval ?? 1));
}
</script>

<ion-content class="ion-padding-bottom">
    <div class="event-details-container">
        <ion-card class="info-card primary-card">
            <ion-card-header>
                <div class="header-badge">
                    <span>{getEventTypeValue(copyEvent.type, getLocale())}</span>
                </div>
                <ion-card-title class="event-title">{copyEvent.title}</ion-card-title>
            </ion-card-header>

            <ion-card-content class="time-container">
                <div class="time-block">
                    <ion-icon name="time-outline" class="item-icon"></ion-icon>
                    <ion-label class="ion-text-wrap">
                        <p>{$t('event.start')}</p>
                        <h2>{new Date(copyEvent.slot.start).toLocaleString(getLocale())}</h2>
                    </ion-label>
                </div>

                <div class="divider-line"></div>

                <div class="time-block">
                    <ion-icon name="flag-outline" class="item-icon"></ion-icon>
                    <ion-label class="ion-text-wrap">
                        <p>{$t('event.end')}</p>
                        <h2>{new Date(copyEvent.slot.end).toLocaleString(getLocale())}</h2>
                    </ion-label>
                </div>

                <div class="divider-line"></div>

                {#if copyEvent.location}
                    <div class="time-block">
                        <ion-icon name="location-outline" slot="start" class="item-icon"></ion-icon>
                        <ion-label class="ion-text-wrap">
                            <p>{$t('event.location')}</p>
                            <h2>{copyEvent.location}</h2>
                        </ion-label>
                    </div>
                    
                    <div class="divider-line"></div>
                {/if}

                {#if copyEvent.description}
                    <div class="time-block">
                        <ion-icon name="document-text-outline" slot="start" class="item-icon"></ion-icon>
                        <ion-label class="ion-text-wrap">
                            <p>{$t('event.description')}</p>
                            <h2>{copyEvent.description}</h2>
                        </ion-label>
                    </div>

                    <div class="divider-line"></div>
                {/if}

                <div class="time-block">
                    <ion-icon name="repeat-outline" slot="start" class="item-icon"></ion-icon>
                    <ion-label class="ion-text-wrap">
                        <p>{$t('event.isRepeated')}</p>
                        <h2>{getEventRepeatTypeValue(copyEvent.repeat, getLocale())}</h2>
                    </ion-label>
                </div>
            </ion-card-content>
        </ion-card>
    </div>
</ion-content>

<style>

    ion-content {
        --padding-top: 16px;
    }
    .event-details-container {
        padding: 16px;
        max-width: 600px;
        margin: 0 auto;
    }

    .info-card {
        margin: 0 0 20px 0;
        border-radius: 16px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
        background: var(--ion-color-step-50, #f9f9f9);
    }

    .header-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--ion-color-primary);
        background-color: rgba(var(--ion-color-primary-rgb), 0.1);
        padding: 4px 10px;
        border-radius: 12px;
        margin-bottom: 8px;
    }

    .event-title {
        font-size: 1.4rem;
        font-weight: 700;
        color: var(--ion-color-dark);
        line-height: 1.3;
    }

    .time-container {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding-top: 0;
    }

    .time-block {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .divider-line {
        height: 1px;
        background-color: var(--ion-color-step-150, #e0e0e0);
        margin-left: 28px;
    }

    .item-icon {
        color: var(--ion-color-primary);
        font-size: 1.25rem;
        margin-right: 12px;
    }

    ion-label p {
        font-size: 0.75rem;
        font-weight: 500;
        color: var(--ion-color-medium);
        margin-bottom: 2px;
    }

    ion-label h2 {
        font-size: 0.95rem;
        font-weight: 600;
        color: var(--ion-color-dark);
        margin: 0;
    }
</style>