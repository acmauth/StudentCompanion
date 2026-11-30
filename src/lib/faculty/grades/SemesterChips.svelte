<script lang="ts">
	import { getSemester } from '$src/lib/faculty/grades/helpers';
	import { t, getLocale } from '$methods/i18n';
	import type { CourseClassType } from '$src/lib/faculty/types/courseType';

	export let coursesBySemester: { [key: string]: CourseClassType[] } = {};
	let semesterId = '';

	function handleClick(semId: string) {
			semesterId = semId;
			const element = document.getElementById(semesterId);
			if (element) {
				element.scrollIntoView({ 
					behavior: 'smooth',
					
				});
			}		
	}
	

</script>


<div class="chipsrow">

	{#each Object.entries(coursesBySemester) as [id, courses]}
	    <!-- svelte-ignore a11y-click-events-have-key-events -->
	    <!-- svelte-ignore a11y-no-static-element-interactions -->
		<ion-chip color="primary" on:click={() => handleClick(id)}>
            <ion-label>{courses[0].year.name} · {getSemester(courses[0].period, getLocale())}</ion-label>
        </ion-chip>
	{/each}

</div>	


<style>
    .chipsrow {
        overflow-x: scroll;
        white-space: nowrap;
        padding-left: 1rem;
        padding-right: 1rem;
        /* background-color: #FBFBF9; */
        &::-webkit-scrollbar {
            display: none;
        };  

    }

	ion-chip {
		color: var(--app-color-primary-dark);
	}

</style>
