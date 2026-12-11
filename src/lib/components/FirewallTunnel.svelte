<!--
	One tunnel mouth of the Great Firewall, drawn as a small sticker: an inked arch with a crate on
	the belt, tier pips above it and a warm glow that turns red as the crate's heat climbs. When the
	censors sweep this lane the mouth is crossed by red scan lines and a siren.
	Purely decorative; the lane button around it keeps the real label and the tap target.
-->
<script lang="ts">
	let {
		tier,
		swept = false,
		heat = 0,
		class: className = ''
	}: {
		tier: number;
		swept?: boolean;
		heat?: number;
		class?: string;
	} = $props();

	const pips = $derived(Array.from({ length: tier }, (_, index) => index));
	const glow = $derived(
		swept || heat >= 12
			? 'var(--color-tie-red)'
			: heat >= 7
				? 'var(--color-mustard)'
				: 'var(--color-explosion-yellow)'
	);
</script>

<svg
	viewBox="0 0 100 62"
	class="block h-auto {className}"
	aria-hidden="true"
	focusable="false"
	preserveAspectRatio="xMidYMid meet"
>
	<!-- Cables strung across the top -->
	<path
		d="M0 5 Q16 -1 32 5 T64 5 T100 5"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2"
		opacity="0.65"
	/>
	<circle cx="16" cy="3.4" r="1.6" fill="var(--color-ink)" opacity="0.65" />
	<circle cx="50" cy="5" r="1.6" fill="var(--color-ink)" opacity="0.65" />
	<circle cx="84" cy="3.4" r="1.6" fill="var(--color-ink)" opacity="0.65" />

	<!-- Tier pips -->
	<g transform="translate(50 12)">
		{#each pips as pip (pip)}
			<circle
				cx={(pip - (tier - 1) / 2) * 7}
				cy="0"
				r="2.3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
		{/each}
	</g>

	<!-- The arch and its dark mouth -->
	<path
		d="M14 58 V35 Q14 20 50 20 Q86 20 86 35 V58 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path
		d="M24 58 V37 Q24 27 50 27 Q76 27 76 37 V58 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path d="M28 58 V38 Q28 31 50 31 Q72 31 72 38 V58 Z" fill={glow} opacity={swept ? 0.36 : 0.16} />

	<!-- Gate bars -->
	<g stroke="var(--color-ink)" stroke-width="1.8" opacity="0.7">
		<path d="M32 58 V41 M40 58 V36 M50 58 V34 M60 58 V36 M68 58 V41" />
	</g>

	<!-- A crate waiting inside -->
	<g transform="translate(39 46)">
		<rect
			width="22"
			height="12"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 4 H22 M0 8 H22 M7 0 V12" stroke="var(--color-ink)" stroke-width="1" />
	</g>

	{#if swept}
		<!-- Scan lines sweeping the mouth -->
		<g
			class="fw-tunnel-scan"
			stroke="var(--color-tie-red)"
			stroke-width="2"
			stroke-dasharray="7 5"
			opacity="0.85"
		>
			<path d="M29 39 H71 M29 47 H71 M29 55 H71" />
		</g>
		<!-- Siren -->
		<g transform="translate(50 22)">
			<circle
				class="fw-siren"
				r="4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
		</g>
	{/if}
</svg>

<style>
	.fw-tunnel-scan {
		animation: fw-scan-lines 1.1s linear infinite;
	}
	.fw-siren {
		animation: fw-siren 0.8s ease-in-out infinite alternate;
	}
	@keyframes fw-scan-lines {
		to {
			stroke-dashoffset: -24;
		}
	}
	@keyframes fw-siren {
		from {
			opacity: 0.4;
		}
		to {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fw-tunnel-scan,
		.fw-siren {
			animation: none;
		}
	}
</style>
