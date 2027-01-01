<!--
	In a normal browser: a small card saying that progress only lives in this browser, with a button
	that carries it into the Telegram Mini App, where it is saved to the account. Hidden in Telegram,
	for a browser with nothing to carry yet, and once closed.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { cloudSave } from '#lib/stores/cloudSave.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import IconCloud from '~icons/lucide/cloud';
	import IconX from '~icons/lucide/x';

	const cloud = cloudSave();
	const account = telegram();

	let root: HTMLElement | undefined = $state();

	const FOCUSABLE =
		'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	function focusAfter(from: HTMLElement | undefined): HTMLElement | undefined {
		if (!from) return undefined;
		const focusables = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
			(element) =>
				element.getClientRects().length > 0 && element.tabIndex >= 0 && !from.contains(element)
		);
		const following = focusables.find((element) =>
			Boolean(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
		);
		return (
			following ??
			[...focusables]
				.reverse()
				.find((element) =>
					Boolean(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING)
				)
		);
	}

	async function dismiss() {
		const target = focusAfter(root);
		cloud.dismissHint();
		await tick();
		if (target?.isConnected) target.focus();
	}
</script>

<div role="status" class="contents">
	{#if !account.inTelegram && cloud.hasLocalProgress && !cloud.hintDismissed}
		<aside
			bind:this={root}
			class="sticker flex items-start gap-3 border-ink bg-sand p-3"
			style:--tilt="-0.5deg"
			aria-label={m.cloud_hint_title()}
		>
			<IconCloud class="mt-0.5 size-7 shrink-0" aria-hidden="true" />
			<div class="flex min-w-0 flex-1 flex-col gap-2">
				<p class="font-bold">{m.cloud_hint_title()}</p>
				<p class="text-sm leading-snug">{m.cloud_hint_body()}</p>
				<button
					type="button"
					class="btn-chunky w-fit bg-explosion-yellow px-3 py-1 text-sm"
					disabled={cloud.transferring}
					aria-busy={cloud.transferring}
					onclick={() => void cloud.moveToTelegram()}
				>
					{m.cloud_hint_button()}
				</button>
			</div>
			<button
				type="button"
				class="btn-chunky min-h-8 min-w-8 shrink-0 px-2 py-1"
				aria-label={m.cloud_hint_dismiss()}
				title={m.cloud_hint_dismiss()}
				onclick={dismiss}
			>
				<IconX class="size-4" aria-hidden="true" />
			</button>
		</aside>
	{/if}
</div>
