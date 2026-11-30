<script lang="ts">
	import StackedNav from "$common/stackedNav"
	import { StatusBar, Style } from "@capacitor/status-bar";
	import Homepage from '$src/routes/pages/faculty/homepage/HomePage.svelte';
	import {onDestroy, onMount} from 'svelte';
	import { darkMode } from "$methods/app/darkMode";
	import { get } from "svelte/store";
    import appConfig from '$src/app.config';

</script>

<ion-tab tab="homepage" >
    <StackedNav root={Homepage} animation={undefined} rootParams={undefined} swipeGesture={undefined}/>
</ion-tab>