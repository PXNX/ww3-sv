<!--
	The raid staging bunker: a concrete briefing room with a flickering bulb, a war table covered
	in maps and pins, a squad of silhouettes around it, a weapon rack, a tactical board, a field
	radio, ammo crates and sandbags. It is assembled from the smaller Raid* scenery groups and is
	purely decorative: hidden from screen readers, no pointer events, and every ambient loop stops
	under reduced motion.
-->
<script lang="ts">
	import RaidAmmoCrate from './RaidAmmoCrate.svelte';
	import RaidRadio from './RaidRadio.svelte';
	import RaidSandbags from './RaidSandbags.svelte';
	import RaidSquadSilhouette from './RaidSquadSilhouette.svelte';
	import RaidTacticalBoard from './RaidTacticalBoard.svelte';
	import RaidWarTable from './RaidWarTable.svelte';
	import RaidWeaponRack from './RaidWeaponRack.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<svg
	class="raid-bunker-scene {className}"
	viewBox="0 0 480 250"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-brick" width="60" height="24" patternUnits="userSpaceOnUse">
			<rect width="60" height="24" fill="var(--color-paper)" />
			<path
				d="M0 12 H60 M20 0 V12 M50 0 V12 M5 12 V24 M35 12 V24 M65 12 V24"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				opacity="0.1"
			/>
		</pattern>
	</defs>

	<!-- the concrete wall, the floor and the ceiling beam -->
	<rect width="480" height="186" fill="url(#{uid}-brick)" />
	<rect y="186" width="480" height="64" fill="var(--color-sand)" />
	<g stroke="var(--color-ink)" opacity="0.18" stroke-width="1.5">
		<path d="M0 204 H480 M0 224 H480 M0 244 H480" />
		<path d="M60 186 V204 M180 186 V204 M300 186 V204 M420 186 V204" />
		<path d="M0 204 V224 M120 204 V224 M240 204 V224 M360 204 V224" />
		<path d="M60 224 V244 M180 224 V244 M300 224 V244 M420 224 V244" />
	</g>
	<rect
		y="178"
		width="480"
		height="9"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		width="480"
		height="14"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		y="14"
		width="480"
		height="6"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- a conduit running along the wall -->
	<path d="M0 32 H480" stroke="var(--color-ink)" stroke-width="5" opacity="0.7" />
	<path d="M0 32 H480" stroke="var(--color-banner-slate)" stroke-width="2.5" />
	{#each [70, 190, 310, 430] as x (x)}
		<rect
			x={x - 3}
			y="28"
			width="6"
			height="8"
			rx="1.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
	{/each}

	<!-- the flickering bulb and its cone of light -->
	<path d="M240 20 V46" stroke="var(--color-ink)" stroke-width="2.5" />
	<rect
		x="233"
		y="44"
		width="14"
		height="9"
		rx="2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<g class="bulb-light">
		<path
			d="M230 62 L250 62 L330 206 L150 206 Z"
			fill="var(--color-explosion-yellow)"
			opacity="0.08"
		/>
		<circle cx="240" cy="58" r="24" fill="var(--color-explosion-yellow)" opacity="0.16" />
	</g>
	<circle
		cx="240"
		cy="58"
		r="9"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path d="M236 57 q4 5 8 0" fill="none" stroke="var(--color-ink)" stroke-width="1.6" />
	<circle cx="237" cy="55" r="2" fill="var(--color-paper)" opacity="0.7" />

	<!-- the tactical board on the right wall -->
	<g transform="translate(400 100) scale(0.92) rotate(-2.5)">
		<RaidTacticalBoard />
	</g>

	<!-- the weapon rack on the left wall -->
	<g transform="translate(96 176) rotate(-1)">
		<RaidWeaponRack />
	</g>

	<!-- the squad behind the table -->
	<g transform="translate(150 220) scale(1.3)">
		<RaidSquadSilhouette pose="point" accent="var(--color-tie-red)" delay={-0.6} />
	</g>
	<g transform="translate(332 220) scale(1.3)">
		<RaidSquadSilhouette pose="stand" accent="var(--color-flag-blue)" delay={-1.8} />
	</g>

	<!-- the war table -->
	<g transform="translate(240 238)">
		<RaidWarTable />
	</g>

	<!-- the squad in front of the table -->
	<g transform="translate(112 243)">
		<RaidSquadSilhouette pose="map" accent="var(--color-explosion-yellow)" delay={-1.1} />
	</g>
	<g transform="translate(366 243)">
		<RaidSquadSilhouette pose="rifle" accent="var(--color-mustard)" delay={-2.4} />
	</g>

	<!-- the field radio in the corner -->
	<g transform="translate(432 240) scale(0.84) rotate(1)">
		<RaidRadio />
	</g>

	<!-- ammo crates and sandbags in the foreground -->
	<g transform="translate(66 241) scale(0.92) rotate(-1.5)">
		<RaidAmmoCrate />
	</g>
	<g transform="translate(298 238) scale(0.8) rotate(1)">
		<RaidSandbags />
	</g>

	<!-- floor cables -->
	<path
		d="M168 236 C140 244 120 240 96 246"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="4"
	/>
	<path
		d="M168 236 C140 244 120 240 96 246"
		fill="none"
		stroke="var(--color-mustard)"
		stroke-width="2"
	/>
	<path
		d="M318 236 C352 244 380 240 404 244"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="4"
	/>
	<path
		d="M318 236 C352 244 380 240 404 244"
		fill="none"
		stroke="var(--color-mustard)"
		stroke-width="2"
	/>

	<!-- a helmet left on the floor -->
	<g transform="translate(196 244)">
		<ellipse cx="1" cy="3" rx="14" ry="3" fill="var(--color-ink)" opacity="0.2" />
		<path
			d="M-13 0 a13 13 0 0 1 26 0 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="-16"
			y="-2"
			width="32"
			height="5"
			rx="2"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
	</g>

	<!-- the inner frame -->
	<rect
		x="1.5"
		y="1.5"
		width="477"
		height="247"
		rx="9"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
</svg>

<style>
	.bulb-light {
		animation: bulb-flicker 5.2s steps(1) infinite;
	}

	@keyframes bulb-flicker {
		0%,
		18%,
		22%,
		60%,
		64%,
		100% {
			opacity: 1;
		}
		19%,
		21%,
		61%,
		63% {
			opacity: 0.45;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bulb-light {
			animation: none;
		}
	}
</style>
