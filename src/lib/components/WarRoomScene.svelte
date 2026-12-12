<!--
	The war room: a concrete bunker with a situation board and wall clocks, the illuminated map
	table ringed by generals, a radio operator at his set and a plotting desk with coffee and a
	banker's lamp. Purely decorative: hidden from screen readers, no pointer events, and every
	ambient loop stops under reduced motion.
-->
<script lang="ts">
	import WarRoomClock from '#lib/components/WarRoomClock.svelte';
	import WarRoomCoffee from '#lib/components/WarRoomCoffee.svelte';
	import WarRoomFlag from '#lib/components/WarRoomFlag.svelte';
	import WarRoomGeneral from '#lib/components/WarRoomGeneral.svelte';
	import WarRoomMapTable from '#lib/components/WarRoomMapTable.svelte';
	import WarRoomRadio from '#lib/components/WarRoomRadio.svelte';
	import WarRoomSituationBoard from '#lib/components/WarRoomSituationBoard.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const rivets = [24, 96, 168, 240, 312, 384, 456, 528, 600, 672];
	const pipeJoints = [70, 210, 350, 490, 630];
	const floorSeams = [60, 140, 220, 300, 380, 460, 540, 620, 700];
	const papers = [
		{ x: 176, y: 166, r: -8 },
		{ x: 512, y: 170, r: 6 },
		{ x: 300, y: 172, r: 14 }
	];
</script>

<svg
	class="warroom-scene {className}"
	viewBox="0 0 720 180"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="720" height="180" rx="4" />
		</clipPath>
		<pattern id="{uid}-wall" width="60" height="26" patternUnits="userSpaceOnUse">
			<rect width="60" height="26" fill="var(--color-paper)" />
			<path
				d="M0 0 H60 M0 13 H60 M0 26 H60"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				opacity="0.1"
			/>
			<path
				d="M0 0 V26 M30 0 V13 M30 13 V26"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				opacity="0.1"
			/>
			<path
				d="M12 18 l5 3 -2 5"
				stroke="var(--color-ink)"
				stroke-width="0.6"
				fill="none"
				opacity="0.12"
			/>
		</pattern>
		<radialGradient id="{uid}-lamp" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.4" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the bunker wall, wainscot and floor -->
		<rect width="720" height="140" fill="url(#{uid}-wall)" />
		<rect y="118" width="720" height="22" fill="var(--color-sand)" />
		<path d="M0 118 H720" stroke="var(--color-ink)" stroke-width="2.5" />
		<rect y="140" width="720" height="40" fill="var(--color-sand)" />
		<path d="M0 140 H720" stroke="var(--color-ink)" stroke-width="2.5" />
		<path d="M0 153 H720 M0 166 H720" stroke="var(--color-ink)" stroke-width="1" opacity="0.2" />
		{#each floorSeams as x (x)}
			<path d="M{x} 153 V166" stroke="var(--color-ink)" stroke-width="1" opacity="0.16" />
		{/each}

		<!-- ceiling beam and the conduit running along the wall -->
		<rect
			width="720"
			height="12"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		{#each rivets as x (x)}
			<circle cx={x} cy="6" r="1.6" fill="var(--color-ink)" opacity="0.3" />
		{/each}
		<path d="M0 22 H720" stroke="var(--color-ink)" stroke-width="7" />
		<path d="M0 22 H720" stroke="var(--color-banner-slate)" stroke-width="4" />
		{#each pipeJoints as x (x)}
			<rect
				x={x - 4}
				y="18"
				width="8"
				height="8"
				rx="2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		{/each}
		<g transform="translate(470 22)">
			<circle r="8" fill="none" stroke="var(--color-ink)" stroke-width="3" />
			<path d="M-8 0 H8 M0 -8 V8" stroke="var(--color-ink)" stroke-width="1.5" />
		</g>

		<!-- lamp light pooling over the table and the radio desk -->
		<ellipse class="wr-lamp-glow" cx="360" cy="104" rx="180" ry="70" fill="url(#{uid}-lamp)" />
		<ellipse cx="626" cy="110" rx="110" ry="52" fill="url(#{uid}-lamp)" opacity="0.7" />

		<!-- the pendant lamps -->
		{#each [[360, 18], [626, 16]] as [x, drop] (x)}
			<g transform="translate({x} 12)">
				<path d="M0 0 V{drop}" stroke="var(--color-ink)" stroke-width="2" />
				<path
					d="M-14 {drop} H14 L20 {drop + 12} H-20 Z"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<ellipse
					cy={drop + 13}
					rx="8"
					ry="2.2"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
		{/each}

		<!-- the wall pieces -->
		<g transform="translate(26 30)">
			<WarRoomSituationBoard />
		</g>
		<g transform="translate(168 48) scale(0.95)">
			<WarRoomClock rotate={-6} />
		</g>
		<g transform="translate(678 42) scale(0.8)">
			<WarRoomClock rotate={14} />
		</g>

		<!-- the roundel over the radio desk -->
		<g transform="translate(505 46)">
			<circle r="16" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle r="12" fill="none" stroke="var(--color-mustard)" stroke-width="2" />
			<path
				d="M0 -8 L2.3 -2.5 L8 -2.5 L3.4 1 L5 6.5 L0 3.2 L-5 6.5 L-3.4 1 L-8 -2.5 L-2.3 -2.5 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
				stroke-linejoin="round"
			/>
		</g>

		<!-- the red field telephone -->
		<g transform="translate(535 76)">
			<rect
				x="-9"
				y="-6"
				width="18"
				height="12"
				rx="1.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M-6 -8 Q 0 -12 6 -8"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linecap="round"
			/>
			<circle
				cx="0"
				cy="0"
				r="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<path d="M-9 6 Q -16 14 -10 22" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
		</g>

		<!-- the generals behind the map table -->
		<g transform="translate(292 140) scale(0.95)">
			<WarRoomGeneral />
		</g>
		<g transform="translate(360 140) scale(1.02)">
			<WarRoomGeneral pointing />
		</g>
		<g transform="translate(424 140) scale(-0.9 0.9)">
			<WarRoomGeneral />
		</g>

		<!-- the map table -->
		<g transform="translate(360 116)">
			<WarRoomMapTable />
		</g>

		<!-- the radio desk: chair, operator, desk, set, coffee and lamp -->
		<g transform="translate(626 126)">
			<rect
				x="-16"
				y="-6"
				width="32"
				height="30"
				rx="5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>
		<g transform="translate(626 126)">
			<path
				d="M-13 2 Q-15 -15 -6 -19 H6 Q15 -15 13 2 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="0"
				cy="-25"
				r="7"
				fill="var(--color-skin)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M-8 -26 Q0 -35 8 -26" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
			<rect x="-11" y="-28" width="4" height="7" rx="2" fill="var(--color-ink)" />
			<rect x="7" y="-28" width="4" height="7" rx="2" fill="var(--color-ink)" />
			<path
				d="M-6 -22 Q 0 -19 6 -22"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				opacity="0.6"
			/>
		</g>

		<!-- the desk -->
		<g transform="translate(626 126)">
			<rect
				x="-80"
				y="0"
				width="160"
				height="9"
				rx="2"
				fill="#b07a3f"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M-72 9 V36 M72 9 V36"
				stroke="var(--color-ink)"
				stroke-width="6"
				stroke-linecap="round"
			/>
			<rect
				x="-64"
				y="14"
				width="128"
				height="5"
				fill="#7a4e2a"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>
		<g transform="translate(592 126) scale(0.82)">
			<WarRoomCoffee />
		</g>
		<g transform="translate(670 126) scale(0.72)">
			<WarRoomRadio />
		</g>

		<!-- the banker's lamp on the desk -->
		<g transform="translate(562 126)">
			<ellipse cx="0" cy="0" rx="13" ry="3" fill="var(--color-ink)" opacity="0.18" />
			<rect
				x="-8"
				y="-3"
				width="16"
				height="3.5"
				rx="1.5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M0 -3 V-14" stroke="var(--color-ink)" stroke-width="2" />
			<path
				d="M-12 -14 H12 L15 -20 H-15 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="0"
				cy="-13.5"
				rx="9"
				ry="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		</g>

		<!-- cables on the floor -->
		<path
			d="M436 154 C 480 166 516 162 552 152"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<path
			d="M436 154 C 480 166 516 162 552 152"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="2"
		/>
		<path
			d="M256 156 C 218 166 184 162 150 152"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<path
			d="M256 156 C 218 166 184 162 150 152"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="2"
		/>

		<!-- the flag stands -->
		<g transform="translate(14 170) scale(1.05)">
			<WarRoomFlag tone="blue" />
		</g>
		<g transform="translate(698 170) scale(1.05)">
			<WarRoomFlag />
		</g>

		<!-- the rolled map leaning on a table leg -->
		<g transform="translate(470 158) rotate(16)">
			<rect
				x="-4"
				y="-22"
				width="9"
				height="22"
				rx="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<ellipse
				cy="-22"
				rx="4.5"
				ry="2"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path d="M-4 -8 H5" stroke="var(--color-tie-red)" stroke-width="1.5" />
		</g>

		<!-- scattered dispatches on the floor -->
		{#each papers as paper (paper.x)}
			<g transform="translate({paper.x} {paper.y}) rotate({paper.r})">
				<rect
					x="-9"
					y="-6"
					width="18"
					height="12"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
				<path d="M-5 -2 H5 M-5 1 H6" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.5" />
			</g>
		{/each}

		<!-- the back of a chair in the foreground -->
		<g transform="translate(118 180)">
			<path
				d="M-28 0 Q-28 -30 0 -30 Q28 -30 28 0"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="6"
			/>
			<path
				d="M-28 0 Q-28 -30 0 -30 Q28 -30 28 0"
				fill="none"
				stroke="var(--color-khaki)"
				stroke-width="3"
			/>
			<path
				d="M-20 -8 Q-14 -20 0 -20"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				opacity="0.5"
			/>
		</g>
	</g>
</svg>

<style>
	.wr-lamp-glow {
		animation: wr-lamp-breathe 5.2s ease-in-out infinite;
	}

	@keyframes wr-lamp-breathe {
		0%,
		100% {
			opacity: 0.7;
		}
		50% {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-lamp-glow {
			animation: none;
		}
	}
</style>
