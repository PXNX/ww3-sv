<!--
	The leave screen, opened from the exit button (and whenever the raid pauses): everything
	collected so far, how far this raid has taken today's quests, and in the bottom right the
	button that confirms leaving the battle. The cross in the top right goes back to the fight.
	While solo the raid stands still behind this screen; in a shared raid the mates' world keeps
	running, so the screen says so.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { RaidGame } from '#lib/stores/raidGame.svelte.js';
	import RaidQuestCard from './RaidQuestCard.svelte';
	import { formatTime } from './raidText';
	import IconCoins from '~icons/lucide/coins';
	import IconGem from '~icons/lucide/gem';
	import IconPackage from '~icons/lucide/package';
	import IconSkull from '~icons/lucide/skull';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconWrench from '~icons/lucide/wrench';
	import IconX from '~icons/lucide/x';
	import IconZap from '~icons/lucide/zap';

	let { game, onResume, onLeave }: { game: RaidGame; onResume: () => void; onLeave: () => void } =
		$props();

	let overlay: HTMLDivElement | undefined = $state();
	let resumeButton: HTMLButtonElement | undefined = $state();

	// Focus lands on Resume while paused and goes back where it was once the raid resumes
	$effect(() => {
		const previous = document.activeElement as HTMLElement | null;
		resumeButton?.focus();
		return () => previous?.focus?.();
	});

	function onKeyDown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			onResume();
			return;
		}
		if (event.key !== 'Tab' || !overlay) return;
		const focusables = [
			...overlay.querySelectorAll<HTMLElement>(
				'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
			)
		].filter((el) => el.getClientRects().length > 0);
		if (focusables.length === 0) return;
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	// The solo raid stands still here, so one look at its state is enough; the shared world goes on
	const raid = untrack(() => game.state);
	const haul = [
		{ icon: IconSparkles, label: 'XP', value: Math.floor(raid.xp), color: 'text-[#7fd3ff]' },
		{ icon: IconCoins, label: m.raid_stat_gold(), value: raid.gold, color: 'text-[#ffd23a]' },
		{ icon: IconWrench, label: m.raid_result_scrap(), value: raid.scrap, color: 'text-[#c9ced4]' },
		{ icon: IconSkull, label: m.raid_stat_kills(), value: raid.kills, color: 'text-[#ff8a8a]' },
		{
			icon: IconGem,
			label: m.raid_result_crystals(),
			value: raid.crystals.length,
			color: 'text-[#c79bff]'
		},
		{ icon: IconPackage, label: m.raid_result_loot(), value: raid.haul.length, color: 'text-white' }
	];
	const { before, after: quests } = untrack(() => game.liveQuests());
</script>

<div
	bind:this={overlay}
	class="fixed inset-0 z-50 flex flex-col gap-3 overflow-y-auto bg-[radial-gradient(ellipse_at_40%_55%,rgb(95_147_236/0.86),rgb(47_88_184/0.88)_55%,rgb(31_60_138/0.9))] pt-[calc(0.75rem+var(--top-inset))] pr-(--hud-right) pb-[calc(0.75rem+env(safe-area-inset-bottom))] pl-(--hud-left) text-white backdrop-blur-[3px]"
	role="dialog"
	aria-modal="true"
	aria-labelledby="raid-leave-title"
	tabindex="-1"
	onkeydown={onKeyDown}
>
	<button
		bind:this={resumeButton}
		type="button"
		class="absolute top-[calc(0.5rem+var(--top-inset))] right-(--hud-right) flex size-12 -skew-x-6 items-center justify-center rounded-md bg-[#d9f3ff] text-[#7a2fd0] shadow-[0_3px_0_rgb(0_0_0/0.25)] active:scale-95"
		aria-label={m.raid_leave_resume()}
		title={m.raid_leave_resume()}
		onclick={onResume}
	>
		<IconX class="size-8 stroke-[3.5]" aria-hidden="true" />
	</button>

	<!-- Collected so far, and today's quests counting this raid -->
	<div class="flex flex-col gap-1 pe-16">
		<span
			id="raid-leave-title"
			class="font-display text-xs font-bold tracking-wide uppercase opacity-80"
			>{m.raid_leave_haul()} · {formatTime(raid.timeMs)}</span
		>
		<dl class="flex flex-wrap gap-1.5 font-display font-bold">
			{#each haul as entry (entry.label)}
				<div
					class="flex items-center gap-1 rounded-lg bg-[#16245a]/60 px-2 py-0.5"
					title={entry.label}
				>
					<dt>
						<entry.icon class="size-4 {entry.color}" aria-hidden="true" /><span class="sr-only"
							>{entry.label}</span
						>
					</dt>
					<dd class="tabular-nums">{entry.value}</dd>
				</div>
			{/each}
		</dl>
		{#if game.worldLive}
			<p class="text-xs font-semibold opacity-85" role="status">{m.coop_paused_hint()}</p>
		{/if}
	</div>
	<section class="flex flex-col gap-1.5" aria-labelledby="raid-leave-quests">
		<h3
			id="raid-leave-quests"
			class="font-display text-sm leading-none font-black uppercase italic"
		>
			{m.raid_quests_title()}
		</h3>
		<div class="grid gap-2 ps-2 pt-1 sm:grid-cols-3">
			{#each quests as quest, index (index)}
				<RaidQuestCard {quest} before={before[index]?.progress ?? 0} compact />
			{/each}
		</div>
	</section>

	<!-- Confirms leaving, in the bottom right -->
	<div class="mt-auto flex flex-col items-end gap-1 pt-2">
		<p dir="auto" class="text-end text-xs font-semibold opacity-85">
			{raid.defense ? m.raid_leave_note_defense() : m.raid_leave_note()}
		</p>
		<button
			type="button"
			class="me-1 flex -skew-x-6 items-center gap-2 rounded-lg border-b-4 border-[#b84300] bg-linear-to-b from-[#ff9a3c] to-[#ff6a10] px-5 py-2.5 font-display text-xl leading-none font-black text-white uppercase italic shadow-[0_4px_0_rgb(0_0_0/0.25)] active:translate-y-0.5"
			onclick={onLeave}
		>
			<IconZap class="size-6 fill-white" aria-hidden="true" />
			{m.raid_leave_confirm()}
		</button>
	</div>
</div>
