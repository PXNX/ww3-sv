<!--
	The Leak Patrol press van: a chunky little news van with a roof dish, a side camera lens, a
	press pass and a flashing beacon, its camera flash sweeping the field. Drawn as an SVG group
	with its wheels at the origin, so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let {
		beam = true,
		class: className = ''
	}: {
		/** Draws the camera flash cone */
		beam?: boolean;
		class?: string;
	} = $props();
</script>

<g class="press-van {className}" aria-hidden="true">
	{#if beam}
		<!-- the flash: the cone leaves the roof dish, so its left edge is the pivot -->
		<g class="van-flash">
			<path d="M0 -31 L112 -52 L112 -6 Z" fill="var(--color-explosion-yellow)" opacity="0.13" />
			<path d="M0 -31 L92 -40 L92 -18 Z" fill="var(--color-explosion-yellow)" opacity="0.11" />
		</g>
	{/if}

	<!-- the hard shadow under the wheels -->
	<ellipse cx="-2" cy="2" rx="36" ry="4" fill="var(--color-ink)" opacity="0.22" />

	<!-- wheels -->
	<circle cx="-19" cy="-1" r="7.5" fill="var(--color-ink)" />
	<circle cx="-19" cy="-1" r="2.8" fill="var(--color-paper)" />
	<circle cx="17" cy="-1" r="7.5" fill="var(--color-ink)" />
	<circle cx="17" cy="-1" r="2.8" fill="var(--color-paper)" />

	<!-- the van body -->
	<path
		d="M-33 -21 Q-33 -24 -30 -24 H20 L33 -12 V-4 H-33 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>

	<!-- the windshield and the blue stripe -->
	<path
		d="M21 -21 L29 -12 H21 Z"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>
	<path
		d="M-30 -12 H18 V-7 H-30 Z"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	<path
		d="M-26 -9.5 H-12 M-8 -9.5 H4"
		stroke="var(--color-paper)"
		stroke-width="1.4"
		opacity="0.7"
	/>

	<!-- the roof dish and its mast -->
	<path d="M-8 -24 V-30" stroke="var(--color-ink)" stroke-width="2" />
	<path
		d="M-16 -30 Q-8 -37 0 -30 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<circle
		cx="-1"
		cy="-32"
		r="1.5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="0.8"
	/>

	<!-- the side camera lens -->
	<circle
		cx="6"
		cy="-15"
		r="4.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle cx="6" cy="-15" r="2" fill="var(--color-ink)" />
	<circle cx="4.8" cy="-16.2" r="0.8" fill="var(--color-paper)" />

	<!-- the press pass clipped to the side -->
	<rect
		x="-27"
		y="-22"
		width="8"
		height="11"
		rx="0.8"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<rect
		x="-24.6"
		y="-19.4"
		width="3.2"
		height="4.2"
		rx="1.6"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="0.7"
	/>
	<path d="M-23 -15.2 V-13.8 M-25 -13.8 H-21" stroke="var(--color-ink)" stroke-width="0.7" />

	<!-- the bumper and the headlight -->
	<rect
		x="31"
		y="-8"
		width="6"
		height="4"
		rx="1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<circle
		cx="35"
		cy="-11"
		r="2.5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>

	<!-- the roof beacon -->
	<path d="M21 -24 V-27" stroke="var(--color-ink)" stroke-width="2" />
	<path
		d="M17 -27 Q21 -33 25 -27 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		stroke-linejoin="round"
	/>
	<circle class="van-beacon" cx="21" cy="-29.5" r="1.8" fill="var(--color-explosion-yellow)" />
</g>

<style>
	.van-flash {
		transform-box: fill-box;
		transform-origin: left center;
		animation: van-sweep 5.4s ease-in-out infinite;
	}

	.van-beacon {
		animation: van-beacon 1.3s steps(2) infinite;
	}

	@keyframes van-sweep {
		0%,
		100% {
			transform: rotate(-6deg);
		}
		50% {
			transform: rotate(6deg);
		}
	}

	@keyframes van-beacon {
		0%,
		45% {
			opacity: 1;
		}
		46%,
		100% {
			opacity: 0.2;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.van-flash,
		.van-beacon {
			animation: none;
		}
	}
</style>
