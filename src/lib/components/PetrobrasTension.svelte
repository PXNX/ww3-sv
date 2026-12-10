<!--
	One front's tension meter: the front's icon and name, its value, and a segmented bar that runs
	from green through amber to red as the front sinks. The bar is a meter for screen readers; the
	ticks, hatch and needle are decoration. A critical bar pulses unless motion is reduced.
-->
<script lang="ts">
	import { tensionOf, tensionTone } from '#lib/game/petrobras/visuals.js';
	import IconBriefcase from '~icons/lucide/briefcase-business';
	import IconMegaphone from '~icons/lucide/megaphone';

	let {
		label,
		value,
		kind,
		neglected = false,
		reducedMotion = false
	}: {
		label: string;
		value: number;
		kind: 'board' | 'society';
		neglected?: boolean;
		reducedMotion?: boolean;
	} = $props();

	const tension = $derived(tensionOf(value));
	const tone = $derived(tensionTone(value));
	const width = $derived(Math.max(0, Math.min(100, value)));
</script>

<div
	class="flex min-w-0 flex-col gap-1 transition-opacity motion-reduce:transition-none"
	class:opacity-70={neglected}
>
	<div class="flex items-baseline justify-between gap-1">
		<p
			dir="auto"
			class="flex min-w-0 items-center gap-1 font-display text-xs leading-none font-bold sm:text-sm"
		>
			{#if kind === 'board'}
				<IconBriefcase class="size-3.5 shrink-0" aria-hidden="true" />
			{:else}
				<IconMegaphone class="size-3.5 shrink-0" aria-hidden="true" />
			{/if}
			<span class="truncate">{label}</span>
		</p>
		<p
			class="shrink-0 font-display text-sm leading-none font-bold tabular-nums"
			class:text-tie-red={tension === 'critical'}
		>
			{value}
		</p>
	</div>
	<div
		class="relative h-3 overflow-hidden rounded-[4px] border-2 border-ink bg-sand"
		class:meter-critical={tension === 'critical' && !reducedMotion}
		role="meter"
		aria-label={label}
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={Math.round(Math.max(0, Math.min(100, value)))}
	>
		<div
			class="absolute inset-y-0 left-0 w-[35%] opacity-25"
			style:background="repeating-linear-gradient(135deg, #e5484d 0 3px, transparent 3px 6px)"
			aria-hidden="true"
		></div>
		<div
			class="h-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
			style:width="{width}%"
			style:background={tone}
		></div>
		<div class="absolute inset-0 flex" aria-hidden="true">
			{#each Array(10) as _, index (index)}
				<span class="flex-1 border-r border-ink/20 last:border-r-0"></span>
			{/each}
		</div>
		<span
			class="absolute inset-y-0 w-0.5 bg-ink"
			style:left="calc({width}% - 1px)"
			aria-hidden="true"
		></span>
	</div>
</div>

<style>
	.meter-critical {
		animation: meter-critical 900ms ease-in-out infinite alternate;
	}

	@keyframes meter-critical {
		to {
			box-shadow:
				var(--shadow-hard-small),
				0 0 0 2px rgb(229 72 77 / 0.55);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.meter-critical {
			animation: none;
		}
	}
</style>
