<!--
	A slim slice of the strait for the top of the board: horizon, swells, a periscope with sonar
	rings, mines on chains, a sweeper and a tanker. Purely decorative: hidden from screen readers,
	and every loop stops under reduced motion.
-->
<script lang="ts">
	import MinefieldLighthouse from './MinefieldLighthouse.svelte';
	import MinefieldMine from './MinefieldMine.svelte';
	import MinefieldPeriscope from './MinefieldPeriscope.svelte';
	import MinefieldSonarRings from './MinefieldSonarRings.svelte';
	import MinefieldSweeper from './MinefieldSweeper.svelte';
	import MinefieldTanker from './MinefieldTanker.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	function swell(y: number, step: number, amp: number): string {
		let d = `M-8 ${y}`;
		for (let x = -8; x < 728; x += step) d += ` Q${x + step / 2} ${y - amp} ${x + step} ${y}`;
		return d;
	}
</script>

<svg
	class="strait-strip {className}"
	viewBox="0 0 720 48"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-banner-slate)" />
			<stop offset="1" stop-color="var(--color-sky)" />
		</linearGradient>
		<linearGradient id="{uid}-sea" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-banner-slate)" />
			<stop offset="1" stop-color="var(--color-stage)" />
		</linearGradient>
	</defs>

	<rect width="720" height="21" fill="url(#{uid}-sky)" />
	<rect y="20" width="720" height="28" fill="url(#{uid}-sea)" />
	<path d="M0 20 H720" stroke="var(--color-ink)" stroke-width="1.6" />

	<!-- a far lighthouse on the horizon -->
	<g transform="translate(112 22) scale(0.25)">
		<MinefieldLighthouse />
	</g>

	<!-- swells -->
	<path
		d={swell(31, 72, 3)}
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.4"
		opacity="0.35"
	/>
	<path
		d={swell(39, 88, 4)}
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.2"
		opacity="0.25"
	/>

	<!-- the periscope and its sonar, kept near the middle so a narrow band still shows it -->
	<g transform="translate(300 33)">
		<MinefieldSonarRings rings={2} />
		<g transform="scale(0.5)">
			<MinefieldPeriscope />
		</g>
	</g>

	<!-- a mine on its chain -->
	<g transform="translate(370 30) scale(0.6)">
		<MinefieldMine chain={24} />
	</g>

	<!-- the sweeper -->
	<g transform="translate(430 34) scale(0.62)">
		<MinefieldSweeper />
	</g>

	<!-- a tanker heading in -->
	<g transform="translate(560 32) scale(0.62)">
		<MinefieldTanker />
	</g>

	<!-- one more mine near the eastern end -->
	<g transform="translate(650 35) scale(0.5)">
		<MinefieldMine chain={20} delay={-1.4} />
	</g>
</svg>
