<!--
	The bunker's weapon rack: a pegboard with a scoped rifle, a double-barrel shotgun and a rocket
	launcher hanging on it, a shelf of ammo tins and a helmet below, and a hazard-tape header. Drawn
	as an SVG group with the base at the origin so a parent <svg> places it with a transform.
	Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const pegs = [-104, -82, -60, -38, -16];
	const holes = [-52, -38, -24, -10, 4, 18, 32, 46];
</script>

<g class="raid-weapon-rack {className}" aria-hidden="true">
	<defs>
		<pattern id="{uid}-tape" width="16" height="10" patternUnits="userSpaceOnUse">
			<rect width="16" height="10" fill="var(--color-explosion-yellow)" />
			<path d="M-2 10 L6 0 M6 10 L14 0" stroke="var(--color-ink)" stroke-width="3.5" />
		</pattern>
	</defs>

	<!-- the hard shadow -->
	<rect
		x="-64"
		y="-122"
		width="128"
		height="122"
		rx="8"
		fill="var(--color-ink)"
		opacity="0.22"
		transform="translate(5 4)"
	/>

	<!-- the back board -->
	<rect
		x="-64"
		y="-122"
		width="128"
		height="122"
		rx="8"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="3.5"
	/>
	<!-- pegboard holes -->
	{#each pegs as y (y)}
		{#each holes as x (x)}
			<circle cx={x} cy={y} r="1.7" fill="var(--color-ink)" opacity="0.28" />
		{/each}
	{/each}

	<!-- the hazard-tape header -->
	<rect
		x="-66"
		y="-130"
		width="132"
		height="13"
		rx="4"
		fill="url(#{uid}-tape)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>

	<!-- the scoped rifle -->
	<g transform="translate(-6 -104)">
		<rect
			x="-46"
			y="-6"
			width="70"
			height="9"
			rx="2"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="20"
			y="-4"
			width="24"
			height="4"
			rx="1.5"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<!-- stock -->
		<path
			d="M-46 -7 L-60 -3 L-60 6 L-44 4 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<!-- magazine -->
		<path
			d="M-16 2 L-12 13 L-4 13 L-6 2 Z"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<!-- scope -->
		<rect
			x="-6"
			y="-14"
			width="22"
			height="6"
			rx="3"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<circle
			cx="-6"
			cy="-11"
			r="3.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<circle
			cx="16"
			cy="-11"
			r="3.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M4 -8 V-6" stroke="var(--color-ink)" stroke-width="2" />
		<!-- the peg hook -->
		<path d="M8 -14 V-20" stroke="var(--color-ink)" stroke-width="2.5" />
	</g>

	<!-- the double-barrel shotgun -->
	<g transform="translate(4 -74)">
		<rect
			x="-38"
			y="-5"
			width="64"
			height="5"
			rx="2"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-38"
			y="1"
			width="60"
			height="5"
			rx="2"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-38 -5 L-52 0 L-50 8 L-36 5 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<rect
			x="-12"
			y="6"
			width="20"
			height="5"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M10 -6 V-14" stroke="var(--color-ink)" stroke-width="2.5" />
	</g>

	<!-- the rocket launcher -->
	<g transform="translate(-2 -36)">
		<rect
			x="-40"
			y="-8"
			width="76"
			height="16"
			rx="8"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<circle
			cx="38"
			cy="0"
			r="8"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M36 -5 Q42 0 36 5" fill="none" stroke="var(--color-ink)" stroke-width="1.8" />
		<rect
			x="-16"
			y="8"
			width="7"
			height="12"
			rx="2"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="4"
			y="-16"
			width="14"
			height="7"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M8 -9 V-6" stroke="var(--color-ink)" stroke-width="2" />
	</g>

	<!-- the shelf -->
	<rect
		x="-64"
		y="-14"
		width="128"
		height="14"
		rx="3"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path d="M-64 -14 H64" stroke="var(--color-paper)" stroke-width="1.5" opacity="0.35" />

	<!-- ammo tin on the shelf -->
	<g transform="translate(-42 -14)">
		<rect
			x="-18"
			y="-20"
			width="36"
			height="20"
			rx="3"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect x="-13" y="-16" width="26" height="6" rx="1" fill="var(--color-paper)" opacity="0.5" />
		<path d="M-8 0 V-5 H8 V0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
	</g>

	<!-- a helmet on the shelf -->
	<g transform="translate(30 -14)">
		<path
			d="M-16 0 a16 16 0 0 1 32 0 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="-19"
			y="-2"
			width="38"
			height="5"
			rx="2"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-6 -14 Q0 -18 6 -14" fill="none" stroke="var(--color-ink)" stroke-width="1.8" />
	</g>

	<!-- a swinging tag on the side -->
	<g transform="translate(58 -70)">
		<g class="rack-tag">
			<path d="M0 0 V12" stroke="var(--color-ink)" stroke-width="2" />
			<g transform="translate(0 12)">
				<rect
					x="-7"
					y="0"
					width="14"
					height="18"
					rx="2"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
					transform="rotate(8 0 9)"
				/>
				<path
					d="M-3 6 H3 M-3 10 H2"
					stroke="var(--color-ink)"
					stroke-width="1.4"
					transform="rotate(8 0 9)"
				/>
			</g>
		</g>
	</g>
</g>

<style>
	.rack-tag {
		transform-box: fill-box;
		transform-origin: top center;
		animation: rack-tag 4.2s ease-in-out infinite;
	}

	@keyframes rack-tag {
		50% {
			transform: rotate(6deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rack-tag {
			animation: none;
		}
	}
</style>
