<!--
	The Leak Patrol truck: a chunky little utility pickup with a hazard stripe, a roof beacon and
	a searchlight that sweeps the pipe field. Drawn as an SVG group with its wheels at the origin,
	so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let {
		beam = true,
		class: className = ''
	}: {
		/** Draws the searchlight cone */
		beam?: boolean;
		class?: string;
	} = $props();
</script>

<g class="patrol-truck {className}" aria-hidden="true">
	{#if beam}
		<!-- the searchlight: the cone leaves the lamp, so its left edge is the pivot -->
		<g class="truck-beam">
			<path d="M37 -20 L126 -42 L126 4 Z" fill="var(--color-explosion-yellow)" opacity="0.14" />
			<path d="M37 -20 L104 -30 L104 -10 Z" fill="var(--color-explosion-yellow)" opacity="0.12" />
		</g>
	{/if}

	<!-- the hard shadow under the wheels -->
	<ellipse cx="-2" cy="2" rx="36" ry="4" fill="var(--color-ink)" opacity="0.22" />

	<!-- wheels -->
	<circle cx="-19" cy="-1" r="7.5" fill="var(--color-ink)" />
	<circle cx="-19" cy="-1" r="2.8" fill="var(--color-paper)" />
	<circle cx="17" cy="-1" r="7.5" fill="var(--color-ink)" />
	<circle cx="17" cy="-1" r="2.8" fill="var(--color-paper)" />

	<!-- the bed, with its hazard stripe -->
	<rect
		x="-33"
		y="-19"
		width="44"
		height="15"
		rx="3"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="-27"
		y="-15"
		width="28"
		height="5"
		rx="1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<path
		d="M-22 -15 L-26 -10 M-16 -15 L-20 -10 M-10 -15 L-14 -10 M-4 -15 L-8 -10"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<!-- the cab and its window -->
	<path
		d="M9 -19 H23 Q33 -19 33 -9 V-4 H9 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path
		d="M14 -16 H22 Q28 -16 28 -9 H14 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>

	<!-- the bumper and the lamp -->
	<rect
		x="32"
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
		cy="-19"
		r="3.2"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>

	<!-- the roof beacon -->
	<path d="M16 -19 V-22" stroke="var(--color-ink)" stroke-width="2" />
	<path
		d="M11 -23 Q16 -30 21 -23 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>
	<circle class="truck-beacon" cx="16" cy="-26" r="2.2" fill="var(--color-explosion-yellow)" />
</g>

<style>
	.truck-beam {
		transform-box: fill-box;
		transform-origin: left center;
		animation: truck-sweep 5.4s ease-in-out infinite;
	}

	.truck-beacon {
		animation: truck-beacon 1.3s steps(2) infinite;
	}

	@keyframes truck-sweep {
		0%,
		100% {
			transform: rotate(-6deg);
		}
		50% {
			transform: rotate(6deg);
		}
	}

	@keyframes truck-beacon {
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
		.truck-beam,
		.truck-beacon {
			animation: none;
		}
	}
</style>
