<script lang="ts">

  export let icon: string = '';
  export let leftLabel: string = '';
  export let rightLabel: string = '';
  export let rightValue: string = '';   // bold top line in stacked block
  export let rightDesc: string = '';    // muted bottom line in stacked block

  $: hasStack = rightValue !== '' || rightDesc !== '';
</script>

<div class="pc-wrapper">
  {#if leftLabel}
    <span class="pc-side">{leftLabel}</span>
  {/if}
  
  <div class="icon-container" aria-hidden>
    <ion-icon icon={icon} class="icon"></ion-icon>
  </div>

  {#if rightLabel}
    <span class="pc-side">{rightLabel}</span>
  {/if}

  {#if hasStack}
    <div class="pc-stack">
      {#if rightValue}<span class="pc-stack-value">{rightValue}</span>{/if}
      {#if rightDesc}<span class="pc-stack-desc">{rightDesc}</span>{/if}
    </div>
  {/if}
</div>

<style>
  .pc-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .pc-side {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--ion-color-medium);
  }

  .pc-stack {
    display: flex;
    flex-direction: column;
  }

  .pc-stack-value {
    font-weight: 600;
    font-size: 1.1rem;
    color: var(--ion-text-color);
  }

  .pc-stack-desc {
    font-size: 0.8rem;
    color: var(--ion-color-medium);
  }

  .icon-container {
    padding: 0.5rem;
    padding-inline-end: 0; 
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .icon {
	  font-size: 2.2rem;
	  color: var(--ion-color-primary);
  }
</style>