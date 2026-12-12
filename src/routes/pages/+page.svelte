<script lang="ts">
	import { goto } from '$app/navigation';
	import { getHomePath } from '$services/authentication/OIDCClient';
	console.log("[src/routes/pages/+page.svelte] Navigating to homepage");
	goto(getHomePath());
</script>