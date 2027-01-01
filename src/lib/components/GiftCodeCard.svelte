<!--
	Redeem a gift code in the supply depot: a text field and a button. The reward, revival tokens or
	Fake News, goes straight into the wallet; a code works once per device.
-->
<script lang="ts">
	import { career } from '#lib/game/career/store.svelte.js';
	import { accountGiftCode } from '#lib/game/giftcode/config.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { paidLookName } from './unlockText.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import IconGift from '~icons/lucide/gift';

	const careerState = career();
	const account = telegram();
	const proMessage = (until: string, revives: number) =>
		m.shop_gift_done_pro({
			date: new Date(until).toLocaleDateString(getLocale(), { dateStyle: 'medium' }),
			count: revives
		});
	let busy = $state(false);

	// A gift link opened the app: show what the bot credited, once
	$effect(() => {
		const gift = account.giftNotice;
		if (!gift) return;
		notice =
			gift.status === 'ok'
				? {
						ok: true,
						text: gift.proUntil
							? proMessage(gift.proUntil, gift.revives)
							: m.shop_gift_done_revive({ count: gift.revives })
					}
				: { ok: false, text: m.shop_gift_used() };
		account.giftNotice = null;
	});

	/** Inside Telegram an account code goes to the bot, which credits it once per account */
	async function redeemWithAccount(gift: string) {
		busy = true;
		const result = await account.redeemGift(gift);
		busy = false;
		if (result.status === 'ok') {
			code = '';
			soundManager().play('chime-big');
			notice = {
				ok: true,
				text: result.proUntil
					? proMessage(result.proUntil, result.revives)
					: m.shop_gift_done_revive({ count: result.revives })
			};
			return;
		}
		soundManager().play('ui-error');
		notice = {
			ok: false,
			text:
				result.status === 'used'
					? m.shop_gift_used()
					: result.status === 'error'
						? m.shop_gift_unavailable()
						: m.shop_gift_unknown()
		};
	}

	let code = $state('');
	let notice = $state<{ text: string; ok: boolean } | null>(null);

	function redeem(event: SubmitEvent) {
		event.preventDefault();
		const gift = accountGiftCode(code);
		if (gift && account.status === 'verified') {
			void redeemWithAccount(gift);
			return;
		}
		const result = careerState.redeemGift(code);
		if (result.status === 'telegram-only') {
			soundManager().play('ui-error');
			notice = { ok: false, text: m.shop_gift_telegram_only() };
			return;
		}
		if (result.status === 'ok') {
			code = '';
			soundManager().play('chime-big');
			notice = {
				ok: true,
				text:
					result.gift.reward === 'revive'
						? m.shop_gift_done_revive({ count: result.gift.value })
						: result.gift.reward === 'look'
							? m.shop_gift_done_look({ name: paidLookName(result.gift.code) })
							: m.shop_gift_done_coins({ count: result.gift.value })
			};
			return;
		}
		soundManager().play('ui-error');
		notice = {
			ok: false,
			text:
				result.status === 'used'
					? m.shop_gift_used()
					: result.status === 'expired'
						? m.shop_gift_expired()
						: m.shop_gift_unknown()
		};
	}
</script>

<section class="panel panel-pad flex h-full flex-col gap-4" aria-labelledby="shop-gift">
	<header class="flex flex-col gap-1.5">
		<h2 id="shop-gift" class="section-title flex items-center gap-2">
			<span
				class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
				aria-hidden="true"
			>
				<IconGift class="size-5 text-flag-blue" />
			</span>
			{m.shop_gift_title()}
		</h2>
		<p id="shop-gift-description" class="text-sm leading-snug opacity-80">
			{m.shop_gift_body()}
		</p>
	</header>
	<form class="flex flex-col gap-2 sm:flex-row" onsubmit={redeem}>
		<input
			type="text"
			class="input min-h-10 w-full min-w-0 font-display text-base tracking-widest uppercase sm:w-auto sm:flex-1"
			placeholder={m.shop_gift_placeholder()}
			aria-label={m.shop_gift_title()}
			aria-describedby="shop-gift-description"
			autocomplete="off"
			autocapitalize="characters"
			spellcheck="false"
			bind:value={code}
			oninput={() => (notice = null)}
		/>
		<button
			type="submit"
			class="btn-chunky min-h-10 bg-explosion-yellow px-4 disabled:cursor-not-allowed disabled:opacity-55"
			disabled={busy || code.trim() === ''}
			aria-busy={busy}
		>
			{m.shop_gift_redeem()}
		</button>
	</form>
	<p
		role="status"
		aria-live="polite"
		class={notice
			? `pop-in rounded-xl border-2 border-ink px-3 py-2 text-sm font-bold ${
					notice.ok ? 'bg-khaki text-paper' : 'bg-tie-red text-paper'
				}`
			: 'sr-only'}
		dir="auto"
	>
		{notice?.text ?? ''}
	</p>
</section>
