<!--
	The consent German law asks for before digital goods are delivered at once (§ 356 BGB): a
	short line in the player's language and the links to the full texts (privacy policy, AGB and
	Widerrufsbelehrung), not the texts themselves. Shown until the player has agreed to the current
	terms; one box can serve several offers.
-->
<script lang="ts">
	import { LEGAL_HREFS } from '#lib/legal/paths.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { m } from '#lib/paraglide/messages.js';

	let { agreed = $bindable(false) }: { agreed?: boolean } = $props();

	const account = telegram();
</script>

{#if account.consent}
	<label class="panel-muted flex items-start gap-2.5 px-3 py-2 text-xs leading-snug">
		<input type="checkbox" class="checkbox checkbox-sm mt-0.5 shrink-0" bind:checked={agreed} />
		<span class="flex min-w-0 flex-col gap-1">
			<span class="font-semibold opacity-75">{m.stars_consent_hint()}</span>
			<span class="flex flex-wrap gap-x-3">
				<a
					href={LEGAL_HREFS.privacy}
					class="inline-flex min-h-8 items-center underline underline-offset-2"
					>{m.legal_privacy_title()}</a
				>
				{#if account.consent.terms}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external page -->
					<a
						href={account.consent.terms}
						target="_blank"
						rel="noopener"
						class="inline-flex min-h-8 items-center underline underline-offset-2"
					>
						{m.stars_terms()}
					</a>
				{/if}
				{#if account.consent.withdrawal}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external page -->
					<a
						href={account.consent.withdrawal}
						target="_blank"
						rel="noopener"
						class="inline-flex min-h-8 items-center underline underline-offset-2"
					>
						{m.stars_withdrawal()}
					</a>
				{/if}
			</span>
		</span>
	</label>
{/if}
