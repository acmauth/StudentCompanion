<ion-card>
    <ion-card-content class="chips">
       <!-- eslint-disable-next-line no-unused-vars -->
        {#each [0,1,2] as i}
            <ion-chip>
                <ion-label>
                    <ion-skeleton-text animated style="width:4rem"/>
                </ion-label>
            </ion-chip>
        {/each}
    </ion-card-content>

    <ion-card-content class="chips">
       <!-- eslint-disable-next-line no-unused-vars -->
        {#each [0,1,2] as i}
            <ion-chip>
                <ion-label>
                    <ion-skeleton-text animated style="width:4rem"/>
                </ion-label>
            </ion-chip>
        {/each}
    </ion-card-content>

    <ion-card-content class="chips">
       <!-- eslint-disable-next-line no-unused-vars -->
        {#each [0,1] as i}
            <ion-chip>
                <ion-label>
                    <ion-skeleton-text animated style="width:4rem"/>
                </ion-label>
            </ion-chip>
        {/each}
    </ion-card-content>
    
    <ion-item-divider class="section-divider"/>
    
    <ion-card-content class="chips">
       <!-- eslint-disable-next-line no-unused-vars -->
        {#each [0,1] as i}
            <ion-chip>
                <ion-label>
                    <ion-skeleton-text animated style="width:4rem"/>
                </ion-label>
            </ion-chip>
        {/each}
    </ion-card-content>

    <ion-item-divider class="section-divider"/>

        <ion-card-content class="chips">
       <!-- eslint-disable-next-line no-unused-vars -->
        {#each [0,1] as i}
            <ion-chip>
                <ion-label>
                    <ion-skeleton-text animated style="width:4rem"/>
                </ion-label>
            </ion-chip>
        {/each}
    </ion-card-content>
</ion-card>

<ion-card class="chart">
    <ion-card-header>
        <ion-skeleton-text animated style="width: 80%"/>
    </ion-card-header>
    <ion-card-content>
        <ion-card-subtitle>
            <ion-skeleton-text animated style="width: 80%"/>
        </ion-card-subtitle>
    </ion-card-content>
</ion-card>

<ion-card class="ExaminedPassed">
    <ion-card-content>
        <ion-card-subtitle>
            <ion-skeleton-text animated style="width: 90%"/>
        </ion-card-subtitle>
    </ion-card-content>

    <ion-item-divider class="section-divider" />

    <ion-card-content>
        <ion-card-subtitle>
            <ion-skeleton-text animated style="width: 90%"/>  
        </ion-card-subtitle>
    </ion-card-content>

    <ion-item-divider class="section-divider"/>

    <ion-card-content>
        <ion-card-subtitle>
            <ion-skeleton-text animated style="width: 90%"/>
        </ion-card-subtitle>
    </ion-card-content>
</ion-card> 


<style>
    .section-divider {
        justify-self: center;
        --background: transparent;
        --padding-start: 0;
        --inner-padding-end: 0;
        min-height: 0.5rem;
        margin: 0 1rem;
    }

    .chart {
        --background: transparent;
        --color: inherit;
        box-shadow: none;
        border: none;
        align-items: center;
    }

    .chips {
        display: flex;
        justify-content: space-evenly;
        align-items: center;
    }
</style>