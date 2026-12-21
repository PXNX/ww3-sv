<!--
	The way into a squad mate's running match: one chunky button naming who is playing, shown on a
	game's start and result screens while a mate's match can be joined. Hidden otherwise, so a game
	can always place it.
-->
<script lang="ts" generics="Info">
	import { m } from '#lib/paraglide/messages.js';
	import type { CoopOffer, CoopSession } from '#lib/game/coop/session.svelte.js';
	import IconUsers from '~icons/lucide/users';

	let {
		session,
		onjoin,
		class: className = ''
	}: {
		session: CoopSession<Info, unknown, unknown, unknown>;
		onjoin: (offer: CoopOffer<Info>) => void;
		class?: string;
	} = $props();

	const offer = $derived(session.offers.length > 0 ? session.bestOffer() : null);
	const names = $derived(offer ? offer.players.map((id) => session.nameOf(id)).join(', ') : '');
</script>

{#if offer}
	<button
		type="button"
		class="btn-chunky w-full flex-col items-start gap-0.5 bg-khaki px-3 py-2 text-left {className}"
		onclick={() => onjoin(offer)}
	>
		<span class="flex items-center gap-1.5 font-display text-lg leading-tight">
			<IconUsers class="size-5 shrink-0" aria-hidden="true" />
			<span dir="auto">{m.coop_join({ names })}</span>
		</span>
		<span class="text-xs leading-snug font-bold opacity-90" dir="auto">{m.coop_join_hint()}</span>
	</button>
{/if}
