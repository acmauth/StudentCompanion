<script lang="ts">


import StackedNav from "$common/stackedNav"
import Grades from '$src/routes/pages/faculty/grades/GradesPage.svelte';
</script>

<ion-tab tab="grades">
	<StackedNav root={Grades} animation={undefined} rootParams={undefined} swipeGesture={undefined}/>
</ion-tab>