<!--
	Small refinery props that fill the empty cells beside the Pipeline Panic landmarks: a valve
	stand, a storage tank, a fractioning column and a flare stack. Decorative only; every motion
	stops under reduced motion.
-->
<script lang="ts">
	let {
		kind,
		reducedMotion = false
	}: {
		kind: 'valve' | 'tank' | 'column' | 'flare';
		reducedMotion?: boolean;
	} = $props();

	const moving = $derived(!reducedMotion);
</script>

<svg viewBox="0 0 100 100" class="size-full" aria-hidden="true" focusable="false">
	<g stroke="var(--color-ink)" stroke-width="4" stroke-linejoin="round">
		{#if kind === 'valve'}
			<rect x="39" y="55" width="22" height="45" fill="var(--color-sky)" />
			<rect x="30" y="64" width="40" height="8" rx="2" fill="var(--color-sky)" />
			<rect x="30" y="80" width="40" height="8" rx="2" fill="var(--color-sky)" />
			<circle cx="50" cy="38" r="25" fill="none" stroke-width="5" />
			<g class="wheel" class:turning={moving}>
				<circle cx="50" cy="38" r="19" fill="none" stroke="var(--color-mustard)" stroke-width="7" />
				<path
					d="M50 19 V57 M31 38 H69 M36.5 24.5 L63.5 51.5 M63.5 24.5 L36.5 51.5"
					stroke="var(--color-mustard)"
					stroke-width="3"
				/>
			</g>
			<circle cx="50" cy="38" r="6" fill="var(--color-ink)" />
		{:else if kind === 'tank'}
			<ellipse
				cx="52"
				cy="88"
				rx="38"
				ry="6"
				fill="var(--color-ink)"
				opacity="0.18"
				stroke="none"
			/>
			<rect x="18" y="42" width="64" height="44" rx="6" fill="var(--color-paper)" />
			<path d="M18 46 Q50 22 82 46 Z" fill="var(--color-paper)" />
			<path d="M18 58 H82 M18 74 H82" stroke-width="2.5" opacity="0.5" />
			<path d="M30 42 V86 M70 42 V86" stroke-width="2" opacity="0.3" />
			<rect x="44" y="12" width="12" height="18" fill="var(--color-sky)" />
			<rect x="38" y="8" width="24" height="7" rx="2" fill="var(--color-sky)" />
			<path d="M82 52 H92 V72 H82" fill="none" stroke-width="3" />
			<circle cx="50" cy="64" r="8" fill="var(--color-paper)" stroke-width="3" />
			<path d="M50 64 L50 59" stroke="var(--color-tie-red)" stroke-width="2.5" />
		{:else if kind === 'column'}
			<ellipse
				cx="50"
				cy="90"
				rx="26"
				ry="5"
				fill="var(--color-ink)"
				opacity="0.18"
				stroke="none"
			/>
			<path d="M32 88 V26 Q50 10 68 26 V88 Z" fill="var(--color-paper)" />
			<path d="M32 38 H68 M32 50 H68 M32 62 H68 M32 74 H68" stroke-width="2.5" opacity="0.45" />
			<path d="M56 20 V88" stroke-width="2" opacity="0.3" stroke-dasharray="3 4" />
			<rect x="24" y="86" width="52" height="8" rx="2" fill="var(--color-khaki)" />
			<path d="M68 30 H86 V60" fill="none" stroke-width="4" />
			<rect x="80" y="58" width="12" height="30" rx="3" fill="var(--color-sky)" />
			<circle cx="50" cy="18" r="4" fill="var(--color-tie-red)" stroke-width="2" />
		{:else}
			<ellipse
				cx="50"
				cy="90"
				rx="28"
				ry="5"
				fill="var(--color-ink)"
				opacity="0.18"
				stroke="none"
			/>
			<path d="M38 90 L44 20 H56 L62 90 Z" fill="var(--color-sky)" />
			<path d="M45 38 H55 M44 58 H56 M43 74 H57" stroke-width="2.5" opacity="0.5" />
			<path d="M44 20 H56" stroke-width="6" />
			<g class="flame" class:burning={moving}>
				<path d="M50 2 Q62 12 54 20 Q50 24 46 20 Q38 12 50 2 Z" fill="var(--color-mustard)" />
				<path d="M50 8 Q56 14 52 19 Q50 21 48 19 Q44 14 50 8 Z" fill="var(--color-tie-red)" />
			</g>
		{/if}
	</g>
</svg>

<style>
	.wheel {
		transform-box: view-box;
		transform-origin: 50px 38px;
	}

	.wheel.turning {
		animation: wheel-turn 14s linear infinite;
	}

	.flame {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	.flame.burning {
		animation: flare-flicker 900ms ease-in-out infinite alternate;
	}

	@keyframes wheel-turn {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes flare-flicker {
		from {
			transform: scale(1, 0.86) translateY(1px);
			opacity: 0.85;
		}
		to {
			transform: scale(0.88, 1.1);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wheel.turning,
		.flame.burning {
			animation: none;
		}
	}
</style>
