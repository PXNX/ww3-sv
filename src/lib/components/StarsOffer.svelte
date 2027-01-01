<!--
	One thing sold for Telegram Stars, with the consent German law asks for before digital goods are
	delivered at once. The consent box only shows until the player has agreed to the current terms;
	its wording comes from the bot in German, because that is the text that is stored. The purchase
	itself is granted by the bot, so the button waits for the wallet to change before saying thanks.
-->
<script lang="ts">
	import type { CatalogueItem } from '#lib/services/telegram.js';
	import { telegram, type PurchaseResult } from '#lib/stores/telegram.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import StarsConsent from './StarsConsent.svelte';
	import IconLoader from '~icons/lucide/loader-circle';
	import IconStar from '~icons/lucide/star';

	interface Props {
		item: CatalogueItem;
		/** Shorter layout for the result sheet */
		compact?: boolean;
		/** Called once the purchase has arrived in the wallet */
		onDone?: () => void;
		/** False when one consent box above serves several offers; bind `agreed` to it */
		showConsent?: boolean;
		agreed?: boolean;
	}

	let {
		item,
		compact = false,
		onDone,
		showConsent = true,
		agreed = $bindable(false)
	}: Props = $props();

	const account = telegram();

	let notice = $state<{ text: string; ok: boolean } | null>(null);

	const needsConsent = $derived(!account.consented && account.consent !== null);

	const NOTICES: Record<PurchaseResult, (() => string) | null> = {
		done: m.stars_done,
		processing: m.stars_processing,
		cancelled: null,
		failed: m.stars_failed,
		consent: m.stars_consent_needed,
		busy: m.stars_busy
	};

	async function buy() {
		if (needsConsent && !agreed) {
			notice = { text: m.stars_consent_needed(), ok: false };
			return;
		}
		notice = null;
		const result = await account.buy(item.sku, agreed);
		const text = NOTICES[result]?.();
		notice = text ? { text, ok: result === 'done' || result === 'processing' } : null;
		if (result === 'done') {
			soundManager().play('chime-big');
			onDone?.();
		} else if (result !== 'cancelled' && result !== 'processing') {
			soundManager().play('ui-error');
		}
	}
</script>

<div class="flex min-w-0 flex-col gap-2" class:text-sm={compact}>
	{#if needsConsent && showConsent}
		<StarsConsent bind:agreed />
	{/if}

	<button
		type="button"
		class="btn-chunky max-w-full bg-explosion-yellow text-start disabled:cursor-not-allowed disabled:opacity-60"
		class:text-sm={compact}
		disabled={account.busy}
		aria-busy={account.busy}
		onclick={buy}
	>
		{#if account.busy}
			<IconLoader
				class="size-5 shrink-0 animate-spin motion-reduce:animate-none"
				aria-hidden="true"
			/>
		{:else}
			<IconStar class="size-5 shrink-0" aria-hidden="true" />
		{/if}
		{item.subscription
			? m.stars_subscribe({ stars: item.stars })
			: compact && item.revives > 0
				? m.gameover_buy_revive({ stars: item.stars })
				: m.stars_buy({ stars: item.stars })}
	</button>

	<p
		role="status"
		aria-live="polite"
		class={notice
			? `pop-in rounded-lg border-2 border-ink px-2 py-1 text-center text-xs leading-snug font-bold ${
					notice.ok ? 'bg-khaki text-paper' : 'bg-tie-red text-paper'
				}`
			: 'sr-only'}
		dir="auto"
	>
		{notice?.text ?? ''}
	</p>
</div>
