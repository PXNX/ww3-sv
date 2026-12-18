<!--
	The squad sheet the arena games share: the raid lobby's squad section, opened from a game's
	start screen. It manages invites, the shared join link and the online friends to invite, and
	starts/stops the squad line while it is open.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import RaidSquadSection from './RaidSquadSection.svelte';
	import IconX from '~icons/lucide/x';

	let { open = false, onclose }: { open?: boolean; onclose: () => void } = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 z-60 grid place-items-center overflow-y-auto bg-ink/60 p-3"
		role="dialog"
		aria-modal="true"
		aria-label={m.squad_title()}
	>
		<div class="relative w-full max-w-md">
			<button
				type="button"
				class="btn-chunky absolute -top-2 -end-2 z-10 grid size-8 place-items-center p-0"
				aria-label={m.game_back()}
				onclick={onclose}
			>
				<IconX class="size-4" aria-hidden="true" />
			</button>
			<RaidSquadSection />
		</div>
	</div>
{/if}
