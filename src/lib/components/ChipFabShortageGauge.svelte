<!--
	The shortage gauge: a cleanroom pressure meter with a filled bar, a hatched danger zone, tick
	marks and a needle. It is purely visual; the bar keeps the progressbar semantics and the label
	the page passes in.
-->
<script lang="ts">
	let {
		value,
		alarming = false,
		label,
		danger = 75,
		class: className = ''
	}: {
		value: number;
		alarming?: boolean;
		label: string;
		/** Percentage from which the gauge reads as critical */
		danger?: number;
		class?: string;
	} = $props();

	const ticks = Array.from({ length: 9 }, (_, index) => (index + 1) * 10);
</script>

<div
	class="relative h-4 w-full {className}"
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={value}
>
	<div class="track absolute inset-0 overflow-hidden rounded-full border-2 border-ink bg-sand">
		<div
			class="fill absolute inset-y-0 left-0 {alarming ? 'fill-alarm' : 'fill-normal'}"
			style:width="{value}%"
		>
			<span class="gloss" aria-hidden="true"></span>
		</div>
		<div class="danger-zone absolute inset-y-0" style:left="{danger}%" aria-hidden="true"></div>
		{#each ticks as tick (tick)}
			<span class="tick" style:left="{tick}%" aria-hidden="true"></span>
		{/each}
		<span class="gloss-track" aria-hidden="true"></span>
	</div>
	<span class="needle {alarming ? 'needle-alarm' : ''}" style:left="{value}%" aria-hidden="true"
	></span>
</div>

<style>
	.track {
		box-shadow: inset 0 2px 3px rgb(17 17 17 / 0.25);
	}

	.fill {
		border-radius: 999px 0 0 999px;
		transition: width 220ms ease-out;
	}

	.fill-normal {
		background: linear-gradient(180deg, #f5c83a, #ddb93c);
	}

	.fill-alarm {
		background:
			repeating-linear-gradient(-45deg, rgb(17 17 17 / 0.28) 0 3px, transparent 3px 7px),
			linear-gradient(180deg, #f0566a, #e5484d);
		animation: alarm-pulse 700ms ease-in-out infinite alternate;
	}

	.gloss {
		position: absolute;
		inset: 1px 2px auto 2px;
		height: 33%;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.4);
	}

	.danger-zone {
		right: 0;
		border-left: 2px dashed rgb(229 72 77 / 0.75);
		background: repeating-linear-gradient(-45deg, rgb(229 72 77 / 0.16) 0 3px, transparent 3px 6px);
	}

	.tick {
		position: absolute;
		top: 1px;
		bottom: 1px;
		width: 1px;
		background: rgb(17 17 17 / 0.28);
	}

	.gloss-track {
		position: absolute;
		inset: 1px 3px auto 3px;
		height: 2px;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.35);
	}

	.needle {
		position: absolute;
		top: -2px;
		width: 3px;
		height: calc(100% + 4px);
		margin-left: -1.5px;
		border-radius: 2px;
		background: var(--color-ink);
		box-shadow: 0 0 0 1px var(--color-paper);
		transition: left 220ms ease-out;
	}

	.needle-alarm {
		background: var(--color-tie-red);
	}

	@keyframes alarm-pulse {
		from {
			filter: brightness(1);
		}
		to {
			filter: brightness(1.3);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fill,
		.needle {
			transition: none;
		}

		.fill-alarm {
			animation: none;
		}
	}
</style>
