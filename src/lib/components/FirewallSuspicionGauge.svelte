<!--
	The sensor gauge: a chunky meter with a marker, quarter ticks and a camera eye that opens wider
	and turns red as suspicion climbs. The role="meter" element carries the accessible name and
	values; everything drawn inside it is decorative.
-->
<script lang="ts">
	let {
		value,
		max,
		label,
		class: className = ''
	}: {
		value: number;
		max: number;
		label: string;
		class?: string;
	} = $props();

	const share = $derived(Math.max(0, Math.min(100, (value / max) * 100)));
	const hot = $derived(value >= max * 0.7);
	const alarm = $derived(value >= max * 0.85);
	const ticks = [25, 50, 75];
</script>

<div
	role="meter"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={Math.round(value)}
	class="gauge {className}"
>
	<div class="track" aria-hidden="true">
		<span class="fill" class:hot class:alarm style:width="{share}%"></span>
		{#each ticks as tick (tick)}
			<span class="tick" style:left="{tick}%"></span>
		{/each}
		<span class="needle" style:left="{share}%"></span>
	</div>
	<span class="eye" class:hot class:alarm aria-hidden="true">
		<span class="pupil"></span>
	</span>
</div>

<style>
	.gauge {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}

	.track {
		position: relative;
		flex: 1;
		height: 0.95rem;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background:
			repeating-linear-gradient(90deg, rgb(17 17 17 / 0.06) 0 7px, transparent 7px 14px),
			var(--color-sand);
		box-shadow: inset 0 2px 0 rgb(17 17 17 / 0.12);
	}

	.fill {
		position: absolute;
		inset: 1px auto 1px 1px;
		max-width: calc(100% - 2px);
		border-radius: 999px;
		background: var(--color-khaki);
		transition:
			width 420ms var(--ease-spring),
			background 300ms ease;
	}

	.fill.hot {
		background: var(--color-mustard);
	}

	.fill.alarm {
		background: var(--color-tie-red);
	}

	.tick {
		position: absolute;
		top: -2px;
		bottom: -2px;
		width: 1.5px;
		background: var(--color-ink);
		opacity: 0.35;
		transform: translateX(-50%);
	}

	.needle {
		position: absolute;
		top: -0.35rem;
		bottom: -0.35rem;
		width: 2px;
		background: var(--color-ink);
		transform: translateX(-50%);
		transition: left 420ms var(--ease-spring);
	}

	.needle::before {
		content: '';
		position: absolute;
		top: -0.28rem;
		left: 50%;
		translate: -50% 0;
		border-right: 4px solid transparent;
		border-bottom: 6px solid var(--color-ink);
		border-left: 4px solid transparent;
	}

	.eye {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: 1.45rem;
		height: 1.45rem;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-paper);
		box-shadow: 2px 2px 0 var(--color-ink);
	}

	.pupil {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 999px;
		background: var(--color-khaki);
		transition:
			width 300ms var(--ease-spring),
			height 300ms var(--ease-spring),
			background 300ms ease;
	}

	.eye.hot .pupil {
		width: 0.66rem;
		height: 0.66rem;
		background: var(--color-mustard);
	}

	.eye.alarm .pupil {
		width: 0.72rem;
		height: 0.72rem;
		background: var(--color-tie-red);
		animation: gauge-alarm 0.8s ease-in-out infinite;
	}

	@keyframes gauge-alarm {
		0%,
		100% {
			opacity: 1;
			scale: 1;
		}
		50% {
			opacity: 0.55;
			scale: 1.18;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fill,
		.needle,
		.pupil {
			transition: none;
		}
		.eye.alarm .pupil {
			animation: none;
		}
	}
</style>
