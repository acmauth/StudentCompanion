<script lang="ts">
	import universityLogo from '$assets/common/university/auth_white.png';
	import { businessOutline, fingerPrintOutline, mailOutline, copyOutline, pencil, personOutline, phonePortraitOutline, bookOutline, idCardOutline, ribbonOutline, globeOutline } from 'ionicons/icons';
	import { Clipboard } from '@capacitor/clipboard';
	import { toastController } from 'ionic-svelte';
	import type { ToastOptions } from '@ionic/core';
	import { t } from '$methods/i18n';
	import { navController } from '$common/stackedNav';
	import AvatarBuilder from '$src/routes/pages/common/avatarBuilder/AvatarEditorPage.svelte'
	import AvatarPreview from '$components/homepage/avatar/AvatarPreview.svelte';
	import { avatarStore } from '$methods/avatar/avatarStore';

	export let amd: string;
	export let username: String;
	export let familyName: String;
	export let givenName: String;
	export let email: String;
	export let departmentName: String;
	export let category: string;
	export let expertise: string;
	export let specialty: string;
	export let workPhone: string | null;
	export let personalWebsite: string | null;

	type InfoField = { icon?: string; image?: string; label: string; value: String; copyable?: boolean };

	$: rows = (
		[
			[{ image: universityLogo, label: $t('homepage.institution'), value: $t('homepage.university') }],
			[
				{ icon: businessOutline, label: $t('homepage.department'), value: departmentName },
				{ icon: bookOutline, label: $t('faculty.homepage.expertise'), value: expertise}
			],
			[
				{ icon: idCardOutline, label: $t('faculty.homepage.category'), value: category },
				{ icon: ribbonOutline, label: $t('faculty.homepage.specialty'), value: specialty}
			],
			[
				{ icon: fingerPrintOutline, label: $t('faculty.homepage.amd'), value: amd, copyable: true }
			],
			[
				{ icon: personOutline, label: $t('homepage.username'), value: username, copyable: true},
			],
			[
				{ icon: mailOutline, label: $t('homepage.email'), value: email, copyable: true }

			],
			[
				{ icon: globeOutline, label: $t('faculty.homepage.website'), value: personalWebsite, copyable: true }, //can be null
			],
			[
				{ icon: phonePortraitOutline, label: $t('faculty.homepage.workphone'), value: workPhone, copyable: true } //can be null
			],
		] as InfoField[][]
	)
		.map((row) => row.filter((field) => !!field.value))
		.filter((row) => row.length > 0);

	async function showToast(toast: ToastOptions) {
		const toast_ = await toastController.create(toast);
		toast_.present();
	}

	const writeToClipboard = async (info: String) => {
		await Clipboard.write({
			string: info as string
		});

		showToast({
			duration: 2000,
			message: $t('homepage.copiedToClipboard'),
			mode: 'ios',
			layout: 'stacked',
			positionAnchor: 'tab-button-homepage',
			cssClass: 'custom-toast'
		});
	};
</script>

<ion-card class="profile-card">
	<div class="profile-header">
		<div class="avatar_button" on:click={() => {navController.push(AvatarBuilder)}} aria-hidden>
			<!-- <img class="avatar" alt="man" src={gender == 'Α' ? man : woman} /> -->
			 <div class="avatar">
				<AvatarPreview size={64} config={$avatarStore}/>
			</div>
			<ion-icon icon={pencil}></ion-icon>
		</div>
		<div class="profile-heading">
			<span class="profile-name">{givenName} <br/> {familyName}</span>
		</div>
	</div>

	<div class="profile-list">
		{#each rows as row}
			<div class="profile-row-group">
				{#each row as field}
					{#if field.copyable}
						<div class="profile-row ion-activatable" role="button" tabindex="0" on:click={() => writeToClipboard(field.value)} on:keydown={(e) => e.key === 'Enter' && writeToClipboard(field.value)}>
							<div class="profile-row-icon">
								{#if field.image}
									<img src={field.image} alt="" class="profile-row-logo" />
								{:else}
									<ion-icon icon={field.icon} />
								{/if}
							</div>
							<div class="profile-row-text">
								{#if field.label}
									<span class="profile-row-label">{field.label}</span>
								{/if}
								<span class="profile-row-value">{field.value}</span>
							</div>
							<ion-icon class="profile-row-copy" icon={copyOutline} />
							<ion-ripple-effect />
						</div>
					{:else}
						<div class="profile-row">
							<div class="profile-row-icon">
								{#if field.image}
									<img src={field.image} alt="" class="profile-row-logo" />
								{:else}
									<ion-icon icon={field.icon} />
								{/if}
							</div>
							<div class="profile-row-text">
								{#if field.label}
									<span class="profile-row-label">{field.label}</span>
								{/if}
								<span class="profile-row-value">{field.value}</span>
							</div>
						</div>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
</ion-card>

<style>
	.profile-card {
		margin: 0.6rem;
		border-radius: 1.1rem;
		box-shadow: none;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.profile-header {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		/* padding: 1.1rem 1.1rem 0.4rem 1.1rem; */
	}

	.avatar_button {
		position: relative;
	}

	.avatar_button ion-icon {
		position: absolute;
		position-anchor: --avatar-anchor;
		bottom: calc(anchor(bottom) + 6px);
		right: calc(anchor(right) + 6px);
		background: var(--color);
		color: var(--ion-color-primary-contrast);
		border-radius: 50%;
		padding: 0.3rem;
		font-size: 0.7rem;
	}

	.avatar {
		anchor-name: --avatar-anchor;
		/* width: 4rem;
		height: 4rem; */
		border-radius: 50%;
		padding: 0.4rem;
		flex-shrink: 0;
	}

	.profile-heading {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.profile-name {
		font-size: 1.1rem;
		font-weight: 700;
		color: var(--ion-text-color);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.profile-list {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		/* padding: 0.4rem 1rem 1rem 1rem; */
	}

	.profile-row-group {
		display: flex;
		gap: 0.4rem;
	}

	.profile-row {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.65rem 0.75rem;
		border-radius: 0.85rem;
		background: var(--ion-color-step-100);
		overflow: hidden;
		min-width: 0;
		flex: 1;
	}

	.profile-row.ion-activatable {
		cursor: pointer;
	}

	.profile-row-icon {
		flex-shrink: 0;
		width: 2.1rem;
		height: 2.1rem;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--ion-color-primary);
		color: var(--ion-color-primary-contrast);
		font-size: 1.05rem;
		overflow: hidden;
	}

	.profile-row-logo {
		width: 100%;
		height: 100%;
		object-fit: contain;
		padding: 0.2rem;
	}

	.profile-row-text {
		display: flex;
		flex-direction: column;
		min-width: 0;
		flex: 1;
	}

	.profile-row-label {
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.3px;
		color: var(--ion-color-medium);
	}

	.profile-row-value {
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--ion-text-color);
		overflow-wrap: break-word;
	}

	.profile-row-copy {
		flex-shrink: 0;
		font-size: 0.95rem;
		color: var(--ion-color-medium);
		opacity: 0.6;
	}
</style>
