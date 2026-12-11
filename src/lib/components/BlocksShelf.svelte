<!--
	A workshop shelf of finished toys: a block tower with a pennant, a toy boat, a
	trophy and a paint can, on a wooden plank with two brackets. Drawn as an SVG group
	with the middle of the plank at the origin, so a parent <svg> can place it with a
	transform. Purely decorative; the glint on the trophy stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="blocks-shelf {className}" aria-hidden="true">
	<!-- the hard shadow under the plank -->
	<rect x="-66" y="3" width="136" height="6" rx="3" fill="var(--color-ink)" opacity="0.15" />

	<!-- the brackets -->
	<path
		d="M-52 3 L-52 12 L-42 3 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>
	<path
		d="M52 3 L52 12 L42 3 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>

	<!-- the plank -->
	<rect
		x="-70"
		y="-7"
		width="140"
		height="10"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path d="M-66 -4 H66" stroke="var(--color-paper)" stroke-width="1.5" opacity="0.35" />

	<!-- the block tower, topped with a pennant -->
	<g transform="translate(-46 -7)">
		<rect
			x="-10"
			y="-14"
			width="20"
			height="14"
			rx="1.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle cx="-4" cy="-7" r="1.8" fill="var(--color-paper)" />
		<circle cx="4" cy="-7" r="1.8" fill="var(--color-paper)" />
		<rect
			x="-8"
			y="-27"
			width="18"
			height="13"
			rx="1.5"
			transform="rotate(-5 1 -20)"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-6"
			y="-38"
			width="14"
			height="11"
			rx="1.5"
			transform="rotate(4 1 -32)"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M1 -38 V-46" stroke="var(--color-ink)" stroke-width="1.5" />
		<path
			d="M1 -46 L9 -43 L1 -40 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>

	<!-- the toy boat -->
	<g transform="translate(-4 -7)">
		<path
			d="M-20 -4 H20 L14 4 H-14 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<rect
			x="-7"
			y="-14"
			width="14"
			height="9"
			rx="1.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<circle cx="-3" cy="-10" r="1.2" fill="var(--color-ink)" />
		<circle cx="3" cy="-10" r="1.2" fill="var(--color-ink)" />
		<path d="M0 -14 V-26" stroke="var(--color-ink)" stroke-width="1.6" />
		<path
			d="M0 -26 L8 -23 L0 -20 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path
			d="M-24 5 Q-20 1 -16 5 Q-12 9 -8 5"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.6"
			stroke-linecap="round"
		/>
	</g>

	<!-- the trophy -->
	<g transform="translate(30 -7)">
		<path
			d="M-8 -22 H8 V-14 Q8 -6 0 -6 Q-8 -6 -8 -14 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-8 -20 Q-15 -20 -13 -14 Q-11 -9 -7 -10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M8 -20 Q15 -20 13 -14 Q11 -9 7 -10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect x="-3" y="-6" width="6" height="4" fill="var(--color-ink)" />
		<rect
			x="-8"
			y="-2"
			width="16"
			height="3"
			rx="1"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path
			d="M0 -18 L1.4 -15 L4.5 -14.6 L2.2 -12.4 L2.8 -9.3 L0 -10.8 L-2.8 -9.3 L-2.2 -12.4 L-4.5 -14.6 L-1.4 -15 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<path
			class="shelf-glint"
			d="M0 -27 L0.9 -24.6 L3.4 -24 L1.3 -22.2 L1.8 -19.7 L0 -21 L-1.8 -19.7 L-1.3 -22.2 L-3.4 -24 L-0.9 -24.6 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>

	<!-- the paint can -->
	<g transform="translate(58 -7)">
		<rect
			x="-7"
			y="-12"
			width="14"
			height="12"
			rx="1.5"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<ellipse
			cx="0"
			cy="-12"
			rx="7"
			ry="2.4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<ellipse cx="0" cy="-12" rx="4" ry="1.3" fill="var(--color-tie-red)" />
		<path d="M-7 -8 H7" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
	</g>
</g>

<style>
	.shelf-glint {
		transform-box: fill-box;
		transform-origin: center;
		animation: shelf-glint 3.2s ease-in-out infinite;
	}

	@keyframes shelf-glint {
		0%,
		60%,
		100% {
			opacity: 0;
			scale: 0.4;
		}
		70% {
			opacity: 1;
			scale: 1.15;
		}
		82% {
			opacity: 0.9;
			scale: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shelf-glint {
			animation: none;
			opacity: 0;
		}
	}
</style>
