<!--
	A single GPU rack, drawn up close: four blade rows that light up as it heats, a big fan that
	spins faster the hotter it runs, a thermometer column, vent slats, a hazard skirt and heat
	waves off the top when it runs hot. Decorative: the button around it carries the label.
-->
<script lang="ts">
	let {
		index = 0,
		heat = 0,
		alarm = false,
		hot = false,
		class: className = ''
	}: {
		index?: number;
		heat?: number;
		alarm?: boolean;
		hot?: boolean;
		class?: string;
	} = $props();

	const uid = $props.id();
	const BLADES = [30, 42, 54, 66];
	const TAGS = ['var(--color-khaki)', 'var(--color-flag-blue)', 'var(--color-mustard)'];

	const fanDuration = $derived(`${Math.max(0.35, 2.4 - heat / 50)}s`);
	const tube = $derived(Math.max(0, Math.min(13, (heat / 100) * 13)));
</script>

<svg
	class="gpugrid-rack {className}"
	viewBox="0 0 72 108"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-hazard" width="10" height="5" patternUnits="userSpaceOnUse">
			<rect width="10" height="5" fill="var(--color-explosion-yellow)" />
			<path d="M-2 5 L3 0 M3 5 L8 0 M8 5 L13 0" stroke="var(--color-ink)" stroke-width="2" />
		</pattern>
	</defs>

	<ellipse cx="36" cy="104" rx="26" ry="3.5" fill="var(--color-ink)" opacity="0.15" />

	<!-- cables out the back -->
	<path d="M12 10 C8 4 4 6 2 13" fill="none" stroke="var(--color-ink)" stroke-width="3" />
	<path d="M12 10 C8 4 4 6 2 13" fill="none" stroke="var(--color-mustard)" stroke-width="1.4" />
	<path d="M60 10 C64 4 68 6 70 13" fill="none" stroke="var(--color-ink)" stroke-width="3" />
	<path
		d="M60 10 C64 4 68 6 70 13"
		fill="none"
		stroke="var(--color-flag-blue)"
		stroke-width="1.4"
	/>

	<!-- heat waves off the top vent -->
	{#if hot}
		{#each [20, 36, 52] as x, wave (x)}
			<path
				class="rack-heat"
				style="animation-delay: {-wave * 0.6}s"
				d="M{x} 10 C{x - 5} 6 {x + 5} 3 {x} 0"
				fill="none"
				stroke={alarm ? 'var(--color-tie-red)' : 'var(--color-mustard)'}
				stroke-width="2.2"
				stroke-linecap="round"
			/>
		{/each}
	{/if}

	<!-- feet -->
	<rect
		x="12"
		y="96"
		width="12"
		height="6"
		rx="2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="48"
		y="96"
		width="12"
		height="6"
		rx="2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>

	<!-- the chassis -->
	<rect
		x="6"
		y="10"
		width="60"
		height="88"
		rx="6"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<rect
		x="10"
		y="14"
		width="52"
		height="80"
		rx="4"
		fill="var(--color-banner-slate)"
		opacity="0.22"
	/>

	<!-- the handle and the top vent -->
	<rect
		x="27"
		y="6"
		width="18"
		height="5"
		rx="2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<g stroke="var(--color-sky)" stroke-width="1.2" opacity="0.5">
		<path d="M15 18 H57 M15 21 H57 M15 24 H57" />
	</g>

	<!-- the blade rows: the hotter, the more light up -->
	{#each BLADES as y, blade (y)}
		{@const lit = heat > blade * 22}
		<rect
			x="13"
			{y}
			width="46"
			height="9"
			rx="2"
			fill={lit
				? alarm
					? 'var(--color-tie-red)'
					: 'var(--color-mustard)'
				: 'var(--color-banner-slate)'}
			opacity={lit ? 1 : 0.6}
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<g stroke={lit ? 'var(--color-ink)' : 'var(--color-sky)'} stroke-width="1" opacity="0.55">
			<path d="M17 {y + 3} H38 M17 {y + 6} H34" />
		</g>
		<circle cx="48" cy={y + 4.5} r="1.7" fill={lit ? 'var(--color-paper)' : 'var(--color-khaki)'} />
		<circle
			class="rack-led"
			style="animation-delay: {-index * 0.4 - blade * 0.2}s"
			cx="53"
			cy={y + 4.5}
			r="1.5"
			fill={lit
				? alarm
					? 'var(--color-explosion-yellow)'
					: 'var(--color-khaki)'
				: 'var(--color-stage)'}
		/>
	{/each}

	<!-- the big fan, faster the hotter it runs -->
	<g transform="translate(26 84)">
		<circle r="11" fill="var(--color-ink)" stroke="var(--color-ink)" stroke-width="2" />
		<circle r="9" fill="var(--color-stage)" />
		<g class="rack-fan" style="animation-duration: {fanDuration}">
			<path d="M0 0C-3 -4 -2 -8 0 -9C3 -8 3 -4 0 0Z" fill="var(--color-sky)" />
			<path d="M0 0C5 -2 8 0 8 2C5 4 2 3 0 0Z" fill="var(--color-sky)" />
			<path d="M0 0C-3 3 -6 4 -8 2C-7 -1 -3 -2 0 0Z" fill="var(--color-sky)" />
		</g>
		<circle r="2.2" fill="var(--color-paper)" />
	</g>

	<!-- the thermometer column -->
	<g>
		<rect
			x="45"
			y="76"
			width="8"
			height="18"
			rx="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="47"
			y={93 - tube}
			width="4"
			height={tube}
			rx="2"
			fill={alarm
				? 'var(--color-tie-red)'
				: hot
					? 'var(--color-explosion-yellow)'
					: 'var(--color-khaki)'}
		/>
		<circle cx="49" cy="90" r="2.6" fill={alarm ? 'var(--color-tie-red)' : 'var(--color-khaki)'} />
		<g stroke="var(--color-ink)" stroke-width="0.8" opacity="0.4">
			<path d="M54 80 H56 M54 84 H56 M54 88 H56" />
		</g>
	</g>

	<!-- hazard skirt -->
	<rect
		x="10"
		y="91"
		width="52"
		height="5"
		fill="url(#{uid}-hazard)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>

	<!-- the rack's own colour tag, so the three read apart -->
	<rect
		x="52"
		y="14"
		width="8"
		height="5"
		rx="1.5"
		fill={TAGS[index % TAGS.length]}
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>

	{#if alarm}
		<rect
			class="rack-alarm"
			x="3"
			y="7"
			width="66"
			height="94"
			rx="8"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2.5"
		/>
	{/if}
</svg>

<style>
	.rack-fan {
		transform-box: fill-box;
		transform-origin: center;
		animation: rack-spin 2s linear infinite;
	}

	.rack-led {
		animation: rack-blink 1.6s steps(1) infinite;
	}

	.rack-heat {
		animation: rack-rise 2.4s ease-in-out infinite;
	}

	.rack-alarm {
		animation: rack-alarm 0.9s ease-in-out infinite alternate;
	}

	@keyframes rack-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes rack-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.3;
		}
	}

	@keyframes rack-rise {
		0% {
			opacity: 0;
			transform: translateY(3px);
		}
		35% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			transform: translateY(-5px);
		}
	}

	@keyframes rack-alarm {
		from {
			opacity: 0.25;
		}
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rack-fan,
		.rack-led,
		.rack-heat,
		.rack-alarm {
			animation: none;
		}
	}
</style>
