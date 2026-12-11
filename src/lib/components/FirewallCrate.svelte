<!--
	A Novideo GPU freight crate: a hand-inked box with a stencilled NOV1DEO stamp, a barcode, a
	stack of GPU cards poking out of the lid and a sticker for the contraband inside. Heat adds
	flames over the lid. Purely decorative (aria-hidden); the order card around it carries the
	real numbers and the accessible text.
-->
<script lang="ts">
	import type { CrateKind } from '#lib/game/firewall/state.js';

	let {
		kind,
		size,
		heat,
		class: className = ''
	}: {
		kind: CrateKind;
		size: number;
		heat: number;
		class?: string;
	} = $props();

	const cards = $derived(Array.from({ length: Math.max(1, size) }, (_, index) => index));
	const flames = $derived(Math.min(3, Math.ceil(heat / 6)));
	const barcode = [0, 1, 2, 3, 4, 5, 6, 7, 8];
</script>

<svg
	viewBox="0 0 140 112"
	class="block h-auto {className}"
	aria-hidden="true"
	focusable="false"
	preserveAspectRatio="xMidYMid meet"
>
	<!-- GPU cards peeking out of the lid -->
	{#each cards as card (card)}
		<g transform="translate({26 + card * 14} 0) rotate({-8 + card * 8} 12 20)">
			<rect
				x="0"
				y="2"
				width="24"
				height="26"
				rx="2"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect x="4" y="7" width="16" height="10" rx="1" fill="var(--color-ink)" opacity="0.35" />
			<path d="M2 24 H22" stroke="var(--color-explosion-yellow)" stroke-width="2" />
		</g>
	{/each}

	<!-- Hard offset shadow, then the crate -->
	<rect x="12" y="24" width="112" height="84" rx="4" fill="var(--color-ink)" opacity="0.9" />
	<rect
		x="4"
		y="16"
		width="112"
		height="84"
		rx="4"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="4"
	/>
	<rect
		x="4"
		y="16"
		width="112"
		height="16"
		rx="4"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="4"
	/>
	<!-- Plank seams and corner strapping -->
	<path d="M4 50 H116 M4 78 H116" stroke="var(--color-ink)" stroke-width="2" opacity="0.45" />
	<path d="M14 32 V100 M106 32 V100" stroke="var(--color-ink)" stroke-width="2" opacity="0.28" />

	<!-- The stencil -->
	<g transform="rotate(-4 60 60)">
		<text x="60" y="57" text-anchor="middle" class="stamp" fill="var(--color-ink)">NOV1DEO</text>
		<text x="60" y="68" text-anchor="middle" class="stamp-sub" fill="var(--color-ink)">GPU</text>
	</g>

	<!-- Barcode -->
	<g transform="translate(14 84)">
		{#each barcode as bar (bar)}
			<rect
				x={bar * 4}
				y="0"
				width={bar % 3 === 0 ? 2.4 : 1.2}
				height="12"
				fill="var(--color-ink)"
				opacity="0.8"
			/>
		{/each}
	</g>

	<!-- Contraband sticker -->
	<g transform="translate(98 84)">
		<circle r="16" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />
		{#if kind === 'a100' || kind === 'h100'}
			<g>
				<rect
					x="-9"
					y="-7"
					width="18"
					height="14"
					rx="2"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect x="-4" y="-3" width="8" height="6" rx="1" fill="var(--color-stage)" />
				<path
					d="M-9 -4 H-12 M-9 0 H-12 M-9 4 H-12 M9 -4 H12 M9 0 H12 M9 4 H12"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>
		{:else if kind === 'blackwell'}
			<g>
				<rect
					x="-10"
					y="-8"
					width="16"
					height="12"
					rx="2"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<rect
					x="-7"
					y="-5"
					width="16"
					height="12"
					rx="2"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<rect
					x="-4"
					y="-2"
					width="16"
					height="12"
					rx="2"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<rect x="1" y="2" width="6" height="4" rx="1" fill="var(--color-stage)" />
			</g>
		{:else if kind === 'gaming'}
			<g>
				<path
					d="M-10 -2 Q-10 -7 -5 -6 H5 Q10 -7 10 -2 L11 5 Q11 8 8 8 Q5 8 4 5 L2 3 H-2 L-4 5 Q-5 8 -8 8 Q-11 8 -11 5 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
				<circle cx="-5" cy="1" r="1.6" fill="var(--color-ink)" />
				<circle cx="5" cy="-1" r="1.3" fill="var(--color-paper)" />
				<circle cx="7" cy="2" r="1.3" fill="var(--color-paper)" />
			</g>
		{:else if kind === 'temu'}
			<g>
				<path
					d="M-9 -6 H-6 L-4 4 H7 L9 -3 H-5"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2.2"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<circle cx="-2" cy="7" r="2" fill="var(--color-ink)" />
				<circle cx="5" cy="7" r="2" fill="var(--color-ink)" />
				<path d="M-2 -1 H5" stroke="var(--color-tie-red)" stroke-width="2" />
			</g>
		{:else if kind === 'tiktok'}
			<g>
				<path
					d="M2 -8 V4 M2 -8 Q2 -3 7 -2"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linecap="round"
				/>
				<circle cx="-1" cy="4" r="4" fill="var(--color-ink)" />
			</g>
		{:else}
			<g>
				<circle
					cx="-6"
					cy="-6"
					r="4"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="6"
					cy="-6"
					r="4"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="0"
					cy="1"
					r="8"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="0"
					cy="3"
					r="3.5"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<circle cx="-3" cy="-1" r="1.2" fill="var(--color-ink)" />
				<circle cx="3" cy="-1" r="1.2" fill="var(--color-ink)" />
				<path d="M-1.5 3 Q0 5 1.5 3" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />
			</g>
		{/if}
	</g>

	<!-- Heat: flames licking over the lid -->
	{#each Array.from({ length: flames }, (_, index) => index) as flame (flame)}
		<g transform="translate({84 + flame * 13} 12)">
			<path
				d="M0 12 Q-7 4 0 -4 Q7 4 0 12 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path d="M0 9 Q-3 5 0 1 Q3 5 0 9 Z" fill="var(--color-explosion-yellow)" />
		</g>
	{/each}
</svg>

<style>
	.stamp {
		font-family: var(--font-display);
		font-size: 15px;
		font-weight: 700;
		letter-spacing: 0.06em;
	}
	.stamp-sub {
		font-family: var(--font-display);
		font-size: 7px;
		font-weight: 700;
		letter-spacing: 0.4em;
		opacity: 0.65;
	}
</style>
