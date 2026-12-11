<!--
	The feed-ranking control room: a wall of ranking dials and an engagement gauge, a glowing
	terminal, a trending ticker, a card stack on its conveyor and a stamp press, wired together
	with cables and a mug of coffee on the desk. Purely decorative: hidden from screen readers,
	no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import FeedtunerCoffee from '#lib/components/FeedtunerCoffee.svelte';
	import FeedtunerFeedStack from '#lib/components/FeedtunerFeedStack.svelte';
	import FeedtunerRankingDial from '#lib/components/FeedtunerRankingDial.svelte';
	import FeedtunerStampPress from '#lib/components/FeedtunerStampPress.svelte';
	import FeedtunerTerminal from '#lib/components/FeedtunerTerminal.svelte';
	import FeedtunerTicker from '#lib/components/FeedtunerTicker.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const leds = [
		{ x: 22, fill: 'var(--color-khaki)' },
		{ x: 34, fill: 'var(--color-tie-red)' },
		{ x: 46, fill: 'var(--color-explosion-yellow)' },
		{ x: 58, fill: 'var(--color-khaki)' },
		{ x: 70, fill: 'var(--color-ink)' }
	];
	const screws = [
		[6, 6],
		[122, 6],
		[6, 76],
		[122, 76]
	];
</script>

<svg
	class="feedtuner-room {className}"
	viewBox="0 0 480 160"
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="480" height="160" />
		</clipPath>
		<pattern id="{uid}-wall" width="32" height="26" patternUnits="userSpaceOnUse">
			<rect width="32" height="26" fill="var(--color-paper)" />
			<path d="M0 25.5 H32" stroke="var(--color-ink)" stroke-width="0.6" opacity="0.07" />
			<circle cx="16" cy="13" r="0.8" fill="var(--color-ink)" opacity="0.08" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the wall and the molding -->
		<rect width="480" height="134" fill="url(#{uid}-wall)" />
		<rect
			width="480"
			height="10"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		{#each [24, 96, 168, 240, 312, 384, 456] as x (x)}
			<circle cx={x} cy="5" r="1.2" fill="var(--color-ink)" opacity="0.35" />
		{/each}

		<!-- the floor -->
		<rect y="134" width="480" height="26" fill="var(--color-sand)" />
		<path d="M0 134 H480" stroke="var(--color-ink)" stroke-width="2.5" />
		{#each [10, 130, 250, 370] as x (x)}
			<path d="M{x} 134 V160" stroke="var(--color-ink)" stroke-width="1" opacity="0.16" />
		{/each}
		{#each [144, 154] as y (y)}
			<path d="M0 {y} H480" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.1" />
		{/each}

		<!-- the cable runs behind the furniture -->
		<path
			d="M34 137 C90 146 150 128 214 137 S336 148 410 136"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M34 137 C90 146 150 128 214 137 S336 148 410 136"
			stroke="var(--color-khaki)"
			stroke-width="1"
			stroke-dasharray="2 4"
		/>
		<path d="M262 137 C280 132 292 140 306 136" stroke="var(--color-ink)" stroke-width="2" />

		<!-- the dial wall -->
		<g transform="translate(6 22) rotate(-0.8)">
			<rect x="3" y="4" width="128" height="82" rx="4" fill="var(--color-ink)" opacity="0.15" />
			<rect
				width="128"
				height="82"
				rx="4"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			{#each screws as [x, y] (x + y)}
				<circle cx={x} cy={y} r="1.5" fill="var(--color-ink)" opacity="0.45" />
			{/each}
			<g transform="translate(36 28)">
				<FeedtunerRankingDial angle={-42} tone="var(--color-explosion-yellow)" />
			</g>
			<g transform="translate(92 28)">
				<FeedtunerRankingDial angle={28} tone="var(--color-tie-red)" delay={0.6} />
			</g>
			<!-- the engagement gauge -->
			<g transform="translate(12 56)">
				<rect width="104" height="9" rx="4.5" fill="var(--color-ink)" opacity="0.12" />
				<rect x="2" y="2" width="62" height="5" rx="2.5" fill="var(--color-khaki)" />
				<rect x="82" y="1" width="20" height="7" rx="3" fill="var(--color-tie-red)" opacity="0.7" />
				<path d="M64 0 V10" stroke="var(--color-ink)" stroke-width="2" />
				<path
					d="M60.5 -3 L67.5 -3 L64 2 Z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
			<!-- the little status lights -->
			{#each leds as led (led.x)}
				<circle
					cx={led.x}
					cy="74"
					r="2.2"
					fill={led.fill}
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
			{/each}
			<path
				d="M80 74 H116"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.25"
				stroke-dasharray="2 3"
			/>
		</g>

		<!-- the terminal -->
		<g transform="translate(142 14)">
			<FeedtunerTerminal />
		</g>

		<!-- the ticker -->
		<g transform="translate(294 12)">
			<FeedtunerTicker />
		</g>

		<!-- the desk -->
		<g>
			<rect
				x="12"
				y="121"
				width="9"
				height="13"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="112"
				y="121"
				width="9"
				height="13"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="2"
				y="112"
				width="130"
				height="9"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M6 116 H128" stroke="var(--color-ink)" stroke-width="1" opacity="0.3" />
			<rect
				x="48"
				y="121"
				width="36"
				height="11"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cx="66" cy="126.5" r="1.6" fill="var(--color-ink)" />
		</g>
		<g transform="translate(28 109.5)">
			<FeedtunerCoffee />
		</g>

		<!-- the stamp press -->
		<g transform="translate(206 134) scale(0.8)">
			<FeedtunerStampPress />
		</g>

		<!-- the conveyor -->
		<g transform="translate(378 118)">
			<FeedtunerFeedStack />
		</g>
	</g>
</svg>
