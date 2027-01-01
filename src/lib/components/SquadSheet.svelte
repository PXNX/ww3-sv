<!--
	The squad sheet the arena games share: the raid lobby's squad section, opened from a game's
	start screen. It manages invites, the shared join link and the online friends to invite, and
	starts/stops the squad line while it is open. A framed dialog with a header of its own; the
	content scrolls inside, so it fits a sideways phone too.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import RaidSquadSection from './RaidSquadSection.svelte';
	import IconUsers from '~icons/lucide/users';
	import IconX from '~icons/lucide/x';

	let { open = false, onclose }: { open?: boolean; onclose: () => void } = $props();

	const uid = $props.id();

	let overlay: HTMLDivElement | undefined = $state();

	const FOCUSABLE =
		'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	$effect(() => {
		if (!open) return;
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		untrack(() => overlay?.focus());
		return () => {
			if (previous?.isConnected) previous.focus();
		};
	});

	function onkeydown(event: KeyboardEvent) {
		if (!open) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			onclose();
			return;
		}
		if (event.key !== 'Tab' || !overlay) return;
		const focusables = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
			(element) => element.getClientRects().length > 0 && element.tabIndex >= 0
		);
		if (focusables.length === 0) {
			event.preventDefault();
			overlay.focus();
			return;
		}
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		const active = document.activeElement;
		if (
			active === overlay ||
			!active ||
			!overlay.contains(active) ||
			!focusables.includes(active as HTMLElement)
		) {
			event.preventDefault();
			(event.shiftKey ? last : first).focus();
			return;
		}
		if (event.shiftKey && active === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		}
	}
</script>

{#if open}
	<div
		bind:this={overlay}
		class="fixed inset-0 z-60 flex items-center justify-center bg-ink/60 p-2 outline-none"
		role="dialog"
		aria-modal="true"
		aria-labelledby="{uid}-title"
		tabindex="-1"
		{onkeydown}
	>
		<!-- The dimmed backdrop closes too -->
		<button
			type="button"
			class="absolute inset-0 cursor-default"
			aria-label={m.squad_close()}
			tabindex="-1"
			onclick={onclose}
		></button>
		<div
			class="relative flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-[16px_8px_18px_10px] border-3 border-ink bg-[#2c1b58] text-white shadow-[5px_5px_0_var(--color-ink)]"
		>
			<div class="flex items-center gap-2 border-b-2 border-white/15 px-2 py-1.5">
				<span
					class="grid size-7 shrink-0 place-items-center rounded-[9px_4px_10px_5px] border-2 border-ink bg-[#22c3b0] shadow-[2px_2px_0_var(--color-ink)]"
				>
					<IconUsers class="size-3.5 text-ink" aria-hidden="true" />
				</span>
				<h2
					id="{uid}-title"
					class="min-w-0 flex-1 truncate font-display text-base leading-none font-black uppercase italic"
				>
					{m.squad_title()}
				</h2>
				<button
					type="button"
					class="grid size-7 shrink-0 place-items-center rounded-md border-b-4 border-black/30 bg-white/15 active:translate-y-0.5"
					aria-label={m.squad_close()}
					onclick={onclose}
				>
					<IconX class="size-3.5 stroke-[3]" aria-hidden="true" />
				</button>
			</div>
			<div class="min-h-0 flex-1 overflow-y-auto p-1.5">
				<RaidSquadSection compact />
			</div>
		</div>
	</div>
{/if}
