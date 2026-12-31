<!--
	Leader filter: every leader side by side as portrait cards, each in front of their country's
	flag. Tapping a leader filters the game list to the games that feature them; tapping again shows
	every game; the highlighted portrait is the only marker of the filter.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { LEADERS, type LeaderId } from '#lib/theme/leaders.js';

	let { selected = $bindable(null) }: { selected?: LeaderId | null } = $props();
</script>

<ul
	class="catalog-leaders flex snap-x gap-1.5 overflow-x-auto p-1.5"
	aria-label={m.home_filter_label()}
>
	{#each LEADERS as leader (leader.id)}
		{@const active = selected === leader.id}
		<li class="flex-none snap-start">
			<button
				type="button"
				class="block cursor-pointer rounded-[10px] transition-[opacity,scale] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-dashed focus-visible:outline-tie-red active:scale-95 {selected &&
				!active
					? 'opacity-50'
					: ''}"
				aria-pressed={active}
				aria-label={m.home_filter_leader({ name: leader.name() })}
				title={leader.name()}
				onclick={() => (selected = active ? null : leader.id)}
			>
				<img
					src={leader.portrait}
					alt=""
					loading="lazy"
					decoding="async"
					draggable="false"
					class="size-11 rounded-[9px] border-2 border-ink object-cover shadow-[2px_2px_0_var(--color-ink)] {active
						? 'ring-3 ring-tie-red ring-offset-2 ring-offset-paper'
						: ''}"
					style:background="url({leader.flag}) center / 100% 100%"
				/>
			</button>
		</li>
	{/each}
</ul>

<style>
	.catalog-leaders {
		margin: 0;
		list-style: none;
		scrollbar-width: thin;
	}

	/* On a wider catalog all leaders fit in a couple of wrapped rows instead of hiding off-screen */
	@container (min-width: 34rem) {
		.catalog-leaders {
			flex-wrap: wrap;
			overflow-x: visible;
		}
	}
</style>
