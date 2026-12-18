<!-- Placeholder for the menu card while the menu loads: day picker, meal tabs, dishes. -->
<ion-card class="skeleton-card">
	<div class="day-row">
		<ion-skeleton-text animated class="circle" />
		<div class="day-text">
			<ion-skeleton-text animated style="width: 40%; height: 1.1rem" />
			<ion-skeleton-text animated style="width: 55%" />
		</div>
		<ion-skeleton-text animated class="circle" />
	</div>

	<div class="tabs">
		{#each { length: 3 } as _}
			<ion-skeleton-text animated style="height: 2.2rem" />
		{/each}
	</div>

	<div class="dishes">
		{#each { length: 3 } as _}
			<ion-skeleton-text animated style="width: 35%; height: 1.4rem; border-radius: 0.6rem" />
			<ion-skeleton-text animated style="width: 80%" />
			<ion-skeleton-text animated style="width: 65%" />
		{/each}
	</div>
</ion-card>

<style>
	.skeleton-card {
		margin-inline: 0;
	}

	.day-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 0.75rem 0.5rem;
	}

	.day-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.circle {
		flex: none;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
	}

	.tabs {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
		padding: 0 0.75rem 0.5rem;
		border-bottom: 1px solid var(--app-color-border);
	}

	.dishes {
		padding: 0.5rem 1.25rem 1.25rem;
	}

	.dishes ion-skeleton-text:nth-child(3n + 1) {
		margin-top: 1rem;
	}
</style>
