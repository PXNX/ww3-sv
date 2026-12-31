<!--
	In a normal browser: a small card saying that progress only lives in this browser, with a button
	that carries it into the Telegram Mini App, where it is saved to the account. Hidden in Telegram,
	for a browser with nothing to carry yet, and once closed.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { cloudSave } from '#lib/stores/cloudSave.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import IconCloud from '~icons/lucide/cloud';
	import IconX from '~icons/lucide/x';

	const cloud = cloudSave();
	const account = telegram();
</script>

{#if !account.inTelegram && cloud.hasLocalProgress && !cloud.hintDismissed}
	<aside class="panel-muted flex min-w-0 items-start gap-2.5 p-3" aria-label={m.cloud_hint_title()}>
		<IconCloud class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
		<div class="flex min-w-0 flex-1 flex-col gap-1.5">
			<p class="font-display text-base leading-tight font-bold">{m.cloud_hint_title()}</p>
			<p class="text-sm leading-snug opacity-80">{m.cloud_hint_body()}</p>
			<button
				type="button"
				class="btn-chunky min-h-8 w-fit max-w-full bg-explosion-yellow px-3 py-1 text-start text-sm disabled:cursor-not-allowed disabled:opacity-60"
				disabled={cloud.transferring}
				onclick={() => void cloud.moveToTelegram()}
			>
				{m.cloud_hint_button()}
			</button>
		</div>
		<button
			type="button"
			class="btn-chunky grid min-h-8 min-w-8 shrink-0 place-items-center p-1.5"
			aria-label={m.cloud_hint_dismiss()}
			title={m.cloud_hint_dismiss()}
			onclick={() => cloud.dismissHint()}
		>
			<IconX class="size-4" aria-hidden="true" />
		</button>
	</aside>
{/if}
