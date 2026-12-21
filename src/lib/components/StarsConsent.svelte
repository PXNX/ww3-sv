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
	<label class="flex items-start gap-2 text-xs leading-snug">
		<input type="checkbox" class="checkbox mt-0.5 checkbox-sm" bind:checked={agreed} />
		<span class="flex flex-col gap-0.5">
			<span class="font-semibold opacity-70">{m.stars_consent_hint()}</span>
			<span class="flex flex-wrap gap-x-3">
				<a href={LEGAL_HREFS.privacy} class="underline">{m.legal_privacy_title()}</a>
				{#if account.consent.terms}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external page -->
					<a href={account.consent.terms} target="_blank" rel="noopener" class="underline">
						{m.stars_terms()}
					</a>
				{/if}
				{#if account.consent.withdrawal}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external page -->
					<a href={account.consent.withdrawal} target="_blank" rel="noopener" class="underline">
						{m.stars_withdrawal()}
					</a>
				{/if}
			</span>
		</span>
	</label>
{/if}
