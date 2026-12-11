<!--
	The merger's shipyard: a warm harbor postcard with a stone quay and a stack of hulls, a
	tugboat puffing smoke, bobbing buoys, and a dry dock where a gantry crane swings the next
	hull into place. Purely decorative: hidden from screen readers, no pointer events, and every
	ambient loop stops under reduced motion.
-->
<script lang="ts">
	import MergeBuoy from '#lib/components/MergeBuoy.svelte';
	import MergeCrane from '#lib/components/MergeCrane.svelte';
	import MergeDryDock from '#lib/components/MergeDryDock.svelte';
	import MergeTugboat from '#lib/components/MergeTugboat.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const stones = [12, 30, 48, 66, 84, 102, 120];
	const bollards = [18, 60, 102];
</script>

<svg
	class="merge-harbor {className}"
	viewBox="0 0 480 104"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-ripple" width="46" height="14" patternUnits="userSpaceOnUse">
			<path
				d="M2 10 q9 -4 18 0 t18 0"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.3"
				opacity="0.35"
			/>
		</pattern>
	</defs>

	<!-- the warm sky, the sun and two drifting clouds -->
	<rect width="480" height="104" fill="var(--color-paper)" />
	<rect y="38" width="480" height="26" fill="var(--color-sand)" opacity="0.55" />
	<circle
		cx="60"
		cy="22"
		r="12"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<g transform="translate(126 15)">
		<g class="merge-harbor-cloud">
			<path
				d="M-14 6 q-1 -7 7 -7 q1 -6 8 -6 q5 -3 9 1 q7 -1 8 5 q6 1 4 7 z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
		</g>
	</g>
	<g transform="translate(330 12) scale(0.8)">
		<g class="merge-harbor-cloud merge-harbor-cloud-late">
			<path
				d="M-14 6 q-1 -7 7 -7 q1 -6 8 -6 q5 -3 9 1 q7 -1 8 5 q6 1 4 7 z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
		</g>
	</g>
	<g fill="none" stroke="var(--color-ink)" stroke-width="1.6" stroke-linecap="round">
		<path d="M206 30 q4 -4 8 0 q4 -4 8 0" />
		<path d="M296 35 q3 -3 6 0 q3 -3 6 0" />
	</g>

	<!-- the far breakwater with its little lighthouse -->
	<path d="M118 62 V58 H252 V62" fill="var(--color-banner-slate)" opacity="0.4" />
	<g transform="translate(244 58)">
		<path
			d="M-3 0 L-2 -16 H2 L3 0 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path d="M-3 -6 H3 M-2.6 -11 H2.6" stroke="var(--color-tie-red)" stroke-width="2" />
		<path
			d="M-2 -16 H2 L0 -20 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle cy="-20" r="1.1" fill="var(--color-explosion-yellow)" />
	</g>

	<!-- the water, its ripples and the sun's reflection -->
	<rect y="62" width="480" height="42" fill="var(--color-flag-blue)" />
	<rect y="62" width="480" height="42" fill="url(#{uid}-ripple)" />
	<path d="M0 62 H480" stroke="var(--color-ink)" stroke-width="2" />
	<rect y="98" width="480" height="6" fill="var(--color-banner-slate)" opacity="0.3" />
	<g stroke="var(--color-explosion-yellow)" stroke-width="2" stroke-linecap="round" opacity="0.55">
		<path d="M48 70 H72 M52 76 H68 M56 82 H64" />
	</g>

	<!-- the mooring line from the quay to the dock gate -->
	<path d="M102 54 Q180 82 262 70" fill="none" stroke="var(--color-ink)" stroke-width="3" />
	<path d="M102 54 Q180 82 262 70" fill="none" stroke="var(--color-mustard)" stroke-width="1.5" />

	<!-- the stone quay -->
	<g>
		<rect
			x="-2"
			y="60"
			width="130"
			height="46"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M-2 70 H128 M-2 80 H128" stroke="var(--color-ink)" stroke-width="1" opacity="0.22" />
		{#each stones as x (x)}
			<path d="M{x} 60 V68" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.35" />
		{/each}
		{#each bollards as x (x)}
			<g transform="translate({x} 60)">
				<path
					d="M-4 0 V-6 H4 V0"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<ellipse
					cy="-7"
					rx="5"
					ry="2"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
			</g>
		{/each}
		<g transform="translate(112 88)">
			<ellipse rx="9" ry="4.5" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<ellipse rx="6" ry="3" fill="none" stroke="var(--color-mustard)" stroke-width="2" />
			<ellipse rx="3" ry="1.5" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
			<path d="M-9 1 q-4 4 -8 1" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
		</g>
	</g>

	<!-- a stack of hulls on the quay, growing with every merge -->
	<g transform="translate(14 60)">
		<path
			d="M2 0 H106 L97 -15 H11 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path d="M12 -5 H96" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.5" />
		<path d="M10 -10 H98" stroke="var(--color-paper)" stroke-width="1" opacity="0.25" />
		<rect
			x="76"
			y="-27"
			width="18"
			height="12"
			rx="1.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="80"
			y="-24"
			width="10"
			height="4"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
		<rect
			x="58"
			y="-24"
			width="7"
			height="9"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path
			d="M28 -15 A5 5 0 0 1 38 -15 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path
			d="M42 -15 A5 5 0 0 1 52 -15 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>

		<path
			d="M24 -15 H78 L72 -27 H30 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.3"
			stroke-linejoin="round"
		/>
		<rect
			x="36"
			y="-35"
			width="15"
			height="8"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="39"
			y="-33"
			width="9"
			height="3.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<rect
			x="58"
			y="-33"
			width="5"
			height="6"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>

		<path
			d="M46 -27 H68 L63 -35 H51 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<path d="M57 -35 V-42" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M57 -42 L65 -39 L57 -36 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.1"
			stroke-linejoin="round"
		/>
	</g>

	<!-- the tug and the buoys -->
	<g transform="translate(188 92)">
		<MergeTugboat delay={0.8} />
	</g>
	<g transform="translate(146 94)">
		<MergeBuoy tone="yellow" delay={0.4} />
	</g>
	<g transform="translate(238 90)">
		<MergeBuoy delay={1.8} />
	</g>

	<!-- the dry dock and the gantry crane over it -->
	<g transform="translate(258 56)">
		<MergeDryDock />
	</g>
	<g transform="translate(368 62)">
		<MergeCrane />
	</g>
</svg>

<style>
	.merge-harbor-cloud {
		animation: merge-harbor-drift 14s ease-in-out infinite;
	}

	.merge-harbor-cloud-late {
		animation-delay: -6s;
	}

	@keyframes merge-harbor-drift {
		50% {
			transform: translate(6px, -1px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.merge-harbor-cloud {
			animation: none;
		}
	}
</style>
