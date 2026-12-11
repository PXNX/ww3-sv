<!--
	The customer's quality gauge: a paper scale with a hazard-striped acceptance band, a target
	notch, tick marks and a chunky needle that swings with the mix. The band and needle use the
	same API-degree scale as the blend state, and data-playfield keeps the scale left-to-right
	inside an RTL page so "heavy" always sits at the low end.
-->
<script lang="ts">
	let {
		quality,
		target,
		bandHalf,
		inBand,
		scale = 50,
		heavy = 12,
		light = 45,
		heavyLabel,
		lightLabel,
		class: className = ''
	}: {
		quality: number;
		target: number;
		bandHalf: number;
		inBand: boolean;
		scale?: number;
		heavy?: number;
		light?: number;
		heavyLabel: string;
		lightLabel: string;
		class?: string;
	} = $props();

	const pct = (value: number) => `${(Math.min(scale, Math.max(0, value)) / scale) * 100}%`;
	const ticks = Array.from({ length: 11 }, (_, index) => index * 10);
	const bandStart = $derived(pct(target - bandHalf));
	const bandWidth = $derived(pct(Math.min(scale, bandHalf * 2)));
	const needle = $derived(pct(quality));
	const targetMark = $derived(pct(target));
</script>

<div class="blend-gauge relative mt-1 h-16 {className}" data-playfield>
	<!-- the tick marks along the top -->
	<div class="absolute inset-x-0 top-0 h-2" aria-hidden="true">
		{#each ticks as tick (tick)}
			<span
				class="absolute top-0 w-px bg-ink {tick % 50 === 0 ? 'h-2 opacity-60' : 'h-1 opacity-30'}"
				style:left="{tick}%"
			></span>
		{/each}
	</div>

	<!-- the scale strip -->
	<div
		class="absolute inset-x-0 top-4 h-6 overflow-hidden rounded-[7px_3px_6px_4px] border-2 border-ink bg-sand shadow-[inset_0_-3px_0_rgb(0_0_0/0.08)]"
	>
		<!-- the customer's acceptance band -->
		<span
			class="absolute inset-y-0 border-x-2 border-ink/50"
			style:left={bandStart}
			style:width={bandWidth}
			style:background="repeating-linear-gradient(45deg, var(--color-explosion-yellow) 0 5px,
			var(--color-mustard) 5px 10px)"
		></span>
		<!-- the target notch -->
		<span class="absolute inset-y-0 w-0.5 bg-ink" style:left={targetMark}></span>
		<!-- the glass shine -->
		<span class="absolute inset-x-1 top-1 h-1 rounded-full bg-paper/50" aria-hidden="true"></span>
	</div>

	<!-- the target flag above the strip -->
	<span
		class="absolute top-2 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-ink"
		style:left={targetMark}
		aria-hidden="true"
	></span>

	<!-- the needle -->
	<div class="blend-needle absolute top-0 -translate-x-1/2" style:left={needle} aria-hidden="true">
		<span
			class="mx-auto block h-10 w-1.5 rounded-full {inBand
				? 'bg-ink'
				: 'bg-tie-red'} shadow-[0_0_0_2px_var(--color-paper)]"
		></span>
		<span
			class="mx-auto -mt-0.5 block size-3 rounded-full border-2 border-ink {inBand
				? 'bg-explosion-yellow'
				: 'bg-tie-red'}"
		></span>
	</div>

	<!-- the ends of the scale -->
	<div
		class="absolute inset-x-0 bottom-0 flex items-baseline justify-between text-[0.65rem] font-bold tabular-nums opacity-70"
	>
		<span dir="auto">{heavyLabel} {heavy}°</span>
		<span dir="auto">{lightLabel} {light}°</span>
	</div>
</div>

<style>
	.blend-needle {
		transition: left 150ms ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.blend-needle {
			transition: none;
		}
	}
</style>
