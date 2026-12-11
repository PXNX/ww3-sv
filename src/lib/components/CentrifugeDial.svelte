<!--
	The big analog dial of Centrifuge Spin: a brass-rimmed instrument with a cream face, a green
	safe band across the middle, red danger arcs at both ends and a red needle that rides the
	drift. The NOTHING / SOMETHING labels from the meme arc along the band and the red zones. When
	the needle really leaves the band the gauge goes into alarm: a red ring pulses, the lamp on top
	lights up and the needle glows, which is the one honest signal in a room full of fake ones.
	A tiny brass rotor on the name plate spins while the game runs (still with reduced motion).
-->
<script lang="ts">
	import { BAND } from '#lib/game/centrifuge/config.js';

	let {
		value,
		spinning = true,
		reducedMotion = false,
		label,
		nothingLabel,
		somethingLabel,
		class: className = '',
		outOfBand = false
	}: {
		/** Needle position, -1 to 1 */
		value: number;
		spinning?: boolean;
		reducedMotion?: boolean;
		label: string;
		/** Text arc for the safe band */
		nothingLabel: string;
		/** Text arc for the red ends of the dial */
		somethingLabel: string;
		class?: string;
		/** The needle really left the band: the gauge goes into alarm */
		outOfBand?: boolean;
	} = $props();

	const CENTER = 100;
	/** Degrees of needle travel from the middle to either end of the dial */
	const SWEEP = 120;
	const FACE = 90;
	const RIM = 97;
	/** Radius the safe band and the danger arcs are drawn on */
	const BAND_RADIUS = 63;
	const bandAngle = BAND * SWEEP;

	/** Angles are in degrees, clockwise from the top of the dial */
	function point(angle: number, radius: number) {
		const radians = (angle * Math.PI) / 180;
		return { x: CENTER + radius * Math.sin(radians), y: CENTER - radius * Math.cos(radians) };
	}

	const coord = (at: { x: number; y: number }) => `${at.x.toFixed(2)} ${at.y.toFixed(2)}`;

	/**
	 * An arc between two angles. The sweep flag follows the direction of travel, so a text path
	 * reads upright when it runs left to right along the top half.
	 */
	function arc(from: number, to: number, radius: number): string {
		const large = Math.abs(to - from) > 180 ? 1 : 0;
		return `M${coord(point(from, radius))} A${radius} ${radius} 0 ${large} ${to > from ? 1 : 0} ${coord(point(to, radius))}`;
	}

	/** Ticks around the gauge, longer and brighter every 30 degrees */
	const ticks = Array.from({ length: Math.round((SWEEP * 2) / 6) + 1 }, (_, index) => {
		const angle = -SWEEP + index * 6;
		const major = (index * 6) % 30 === 0;
		return { angle, major, from: point(angle, 82), to: point(angle, major ? 73 : 78) };
	});

	const bolts = [45, 135, 225, 315].map((boltAngle) => ({
		boltAngle,
		at: point(boltAngle, RIM - 3.5)
	}));

	const angle = $derived(Math.max(-1, Math.min(1, value)) * SWEEP);
</script>

<svg
	viewBox="0 0 200 200"
	role="img"
	aria-label={label}
	class="{className} dial-gauge"
	class:dial-danger={outOfBand}
	class:still={reducedMotion}
>
	<defs>
		<path id="cf-band-text" d={arc(-bandAngle + 2.5, bandAngle - 2.5, BAND_RADIUS)} />
		<path id="cf-danger-text-right" d={arc(bandAngle + 2.5, SWEEP - 2.5, BAND_RADIUS)} />
		<path id="cf-danger-text-left" d={arc(-bandAngle - 2.5, -SWEEP + 2.5, BAND_RADIUS)} />
		<radialGradient id="cf-face-shade" cx="45%" cy="38%" r="70%">
			<stop offset="0" stop-color="#fffaf0" />
			<stop offset="0.7" stop-color="#f4edda" />
			<stop offset="1" stop-color="#e2d7bc" />
		</radialGradient>
	</defs>

	<!-- The brass case and the instrument face -->
	<circle cx={CENTER} cy={CENTER} r={RIM} fill="#3a2c1a" stroke="#141414" stroke-width="5" />
	<circle
		cx={CENTER}
		cy={CENTER}
		r={FACE}
		fill="url(#cf-face-shade)"
		stroke="#141414"
		stroke-width="2"
	/>
	<circle cx={CENTER} cy={CENTER} r={FACE - 2} fill="none" stroke="#c9b98d" stroke-width="1.2" />
	<circle
		cx={CENTER}
		cy={CENTER}
		r={RIM - 4}
		fill="none"
		stroke="#d9b23a"
		stroke-width="2"
		opacity="0.75"
	/>

	<!-- Ticks, coloured by the zone they sit over -->
	{#each ticks as tick (tick.angle)}
		<line
			x1={tick.from.x}
			y1={tick.from.y}
			x2={tick.to.x}
			y2={tick.to.y}
			stroke={Math.abs(tick.angle) <= bandAngle ? '#4d7a55' : '#8a2f34'}
			stroke-width={tick.major ? 2 : 1}
			stroke-linecap="round"
			opacity={tick.major ? 0.9 : 0.55}
		/>
	{/each}

	<!-- The dark groove the whole band sits in -->
	<path d={arc(-SWEEP, SWEEP, BAND_RADIUS)} fill="none" stroke="#141414" stroke-width="13" />

	<!-- The safe band: a wide green stretch with a lighter inner line -->
	<path d={arc(-bandAngle, bandAngle, BAND_RADIUS)} fill="none" stroke="#5c9b6a" stroke-width="9" />
	<path
		d={arc(-bandAngle + 1, bandAngle - 1, BAND_RADIUS)}
		fill="none"
		stroke="#8fca9a"
		stroke-width="3"
		opacity="0.7"
	/>

	<!-- The red ends, with hazard hatching -->
	<path d={arc(-SWEEP, -bandAngle, BAND_RADIUS)} fill="none" stroke="#c8393f" stroke-width="9" />
	<path d={arc(bandAngle, SWEEP, BAND_RADIUS)} fill="none" stroke="#c8393f" stroke-width="9" />
	<path
		d={arc(-SWEEP, -bandAngle, BAND_RADIUS)}
		fill="none"
		stroke="#f4edda"
		stroke-width="9"
		stroke-dasharray="2 5"
		opacity="0.25"
	/>
	<path
		d={arc(bandAngle, SWEEP, BAND_RADIUS)}
		fill="none"
		stroke="#f4edda"
		stroke-width="9"
		stroke-dasharray="2 5"
		opacity="0.25"
	/>

	<!-- The edges of the band -->
	{#each [-bandAngle, bandAngle] as edge (edge)}
		{@const inner = point(edge, BAND_RADIUS - 6)}
		{@const outer = point(edge, BAND_RADIUS + 6)}
		<line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="#141414" stroke-width="2.5" />
	{/each}

	<!-- NOTHING along the safe band, SOMETHING along both red ends -->
	<g
		font-family="Impact, 'Arial Narrow', sans-serif"
		text-anchor="middle"
		aria-hidden="true"
		stroke="none"
	>
		<text font-size="7" font-weight="700" letter-spacing="0.8" fill="#173a1e">
			<textPath href="#cf-band-text" startOffset="50%">{nothingLabel}</textPath>
		</text>
		<text font-size="5.4" font-weight="700" letter-spacing="0.4" fill="#fff">
			<textPath href="#cf-danger-text-right" startOffset="50%">{somethingLabel}</textPath>
		</text>
		<text font-size="5.4" font-weight="700" letter-spacing="0.4" fill="#fff">
			<textPath href="#cf-danger-text-left" startOffset="50%">{somethingLabel}</textPath>
		</text>
	</g>

	<!-- Case screws -->
	{#each bolts as bolt (bolt.boltAngle)}
		<g transform="translate({bolt.at.x} {bolt.at.y})">
			<circle r="3" fill="#d9b23a" stroke="#141414" stroke-width="1.2" />
			<line x1="-1.7" y1="0" x2="1.7" y2="0" stroke="#141414" stroke-width="0.9" />
		</g>
	{/each}

	<!-- Glass highlights -->
	<path
		d={arc(-108, -38, 77)}
		fill="none"
		stroke="#fff"
		stroke-width="5"
		stroke-linecap="round"
		opacity="0.22"
	/>
	<path
		d={arc(-100, -58, 84)}
		fill="none"
		stroke="#fff"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.16"
	/>

	<!-- The alarm lamp on top of the case -->
	<g transform="translate(100 10)" class="lamp" class:lamp-on={outOfBand}>
		<rect
			x="-10"
			y="1"
			width="20"
			height="5"
			rx="1.5"
			fill="#3a3a3a"
			stroke="#141414"
			stroke-width="1.2"
		/>
		<ellipse
			class="lamp-dome"
			cx="0"
			cy="-3"
			rx="7.5"
			ry="6"
			fill="#7a2a2e"
			stroke="#141414"
			stroke-width="1.6"
		/>
		<ellipse cx="-2.2" cy="-5" rx="2.2" ry="1.5" fill="#ffb3b6" opacity="0.6" />
	</g>

	<!-- The brass name plate with a tiny spinning centrifuge rotor -->
	<g transform="translate(100 170)">
		<rect
			x="-27"
			y="-8"
			width="54"
			height="16"
			rx="3"
			fill="#d9b23a"
			stroke="#141414"
			stroke-width="1.6"
		/>
		<rect x="-23" y="-5" width="46" height="10" rx="2" fill="#f4edda" opacity="0.3" />
		<circle cx="-19" cy="0" r="1.5" fill="#6b4f14" />
		<circle cx="19" cy="0" r="1.5" fill="#6b4f14" />
		<g class="rotor" class:spin={spinning && !reducedMotion}>
			{#each [0, 120, 240] as turn (turn)}
				<circle cx="0" cy="-4" r="1.8" fill="#141414" transform="rotate({turn})" />
			{/each}
		</g>
	</g>

	<!-- The alarm ring, only visible while the needle is really out -->
	<circle
		class="alarm-ring"
		cx={CENTER}
		cy={CENTER}
		r="86"
		fill="none"
		stroke="#e5484d"
		stroke-width="3"
	/>

	<!-- The needle, with its counterweight and the brass hub -->
	<g transform="rotate({angle} 100 100)" class="needle">
		<path
			d="M98.2 104 L100 22 L101.8 104 Z"
			fill="#d64545"
			stroke="#141414"
			stroke-width="1.8"
			stroke-linejoin="round"
		/>
		<path d="M99.2 36 L100.4 36 L100.7 98 L99.3 98 Z" fill="#fff" opacity="0.4" />
		<path
			d="M98.8 104 L101.2 104 L100.7 118 L99.3 118 Z"
			fill="#8f2f34"
			stroke="#141414"
			stroke-width="1.4"
		/>
		<circle cx="100" cy="118" r="4.6" fill="#d9b23a" stroke="#141414" stroke-width="2" />
		<circle cx="100" cy="100" r="10" fill="#d9b23a" stroke="#141414" stroke-width="2.4" />
		<circle cx="100" cy="100" r="3.2" fill="#6b4f14" stroke="#141414" stroke-width="1.2" />
	</g>
</svg>

<style>
	.rotor {
		transform-box: fill-box;
		transform-origin: center;
	}

	.spin {
		animation: rotor-turn 1.6s linear infinite;
		animation-play-state: var(--play, running);
	}

	.lamp-on {
		filter: drop-shadow(0 0 6px #ff4d52);
	}

	.lamp-on .lamp-dome {
		fill: #ff4d52;
		animation: lamp-blink 700ms steps(2, jump-none) infinite;
		animation-play-state: var(--play, running);
	}

	.alarm-ring {
		opacity: 0;
	}

	.dial-danger .alarm-ring {
		animation: alarm-pulse 900ms ease-in-out infinite;
		animation-play-state: var(--play, running);
	}

	.dial-danger .needle {
		filter: drop-shadow(0 0 5px rgb(229 72 77 / 0.9));
	}

	.still .spin,
	.still.lamp-on .lamp-dome,
	.still.dial-danger .alarm-ring {
		animation: none;
	}

	.still.dial-danger .needle {
		filter: none;
	}

	@keyframes rotor-turn {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes lamp-blink {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.45;
		}
	}

	@keyframes alarm-pulse {
		0%,
		100% {
			opacity: 0.12;
			stroke-width: 2;
		}
		50% {
			opacity: 0.85;
			stroke-width: 5;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spin,
		.lamp-on .lamp-dome,
		.dial-danger .alarm-ring {
			animation: none;
		}
	}
</style>
