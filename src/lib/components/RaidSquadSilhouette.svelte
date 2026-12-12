<!--
	A raider of the staging bunker's squad, drawn as a near-black silhouette with an ink outline and
	a single coloured accent (helmet band, visor or shoulder patch). Poses: standing, pointing at the
	war table, holding a rifle or carrying a rolled map. Drawn as an SVG group with the feet at the
	origin, so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let {
		pose = 'stand',
		accent = 'var(--color-tie-red)',
		delay = 0,
		class: className = ''
	}: {
		pose?: 'stand' | 'point' | 'rifle' | 'map';
		/** Any CSS colour; the helmet band, visor and patch use it */
		accent?: string;
		/** Seconds of breathing offset, so the squad does not move in lockstep */
		delay?: number;
		class?: string;
	} = $props();
</script>

<g
	class="squad-figure {className}"
	style:animation-delay="{delay}s"
	aria-hidden="true"
	data-pose={pose}
>
	<!-- the hard shadow on the floor -->
	<ellipse cx="0" cy="1" rx="17" ry="4.5" fill="var(--color-ink)" opacity="0.22" />

	<!-- legs and boots -->
	<path
		d="M-11 -34 L-4 -34 L-7 -6 L-16 -6 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path
		d="M4 -34 L11 -34 L15 -6 L7 -6 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path
		d="M-19 -7 H-7 L-5 -1 H-20 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path
		d="M6 -7 H17 L20 -1 H5 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>

	<!-- torso, belt and shoulder patch -->
	<path
		d="M-15 -59 Q0 -67 15 -59 L18 -45 Q19 -35 14 -30 H-14 Q-19 -35 -18 -45 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<rect
		x="-15"
		y="-37"
		width="30"
		height="6"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="8"
		y="-55"
		width="8"
		height="7"
		rx="2"
		fill={accent}
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>

	<!-- head, visor and helmet -->
	<circle
		cx="0"
		cy="-67"
		r="8.5"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<rect x="-5.5" y="-69" width="11" height="3.4" rx="1.6" fill={accent} opacity="0.9" />
	<path
		d="M-10.5 -69 A10.5 10.5 0 0 1 10.5 -69 Z"
		fill={accent}
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<rect
		x="-13"
		y="-70"
		width="26"
		height="4"
		rx="2"
		fill={accent}
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	{#if pose === 'stand'}
		<!-- both arms at rest -->
		<path
			d="M-16 -54 Q-24 -44 -22 -32"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M-16 -54 Q-24 -44 -22 -32"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
		<path
			d="M16 -54 Q24 -44 22 -32"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M16 -54 Q24 -44 22 -32"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
	{:else if pose === 'point'}
		<!-- one arm out over the map, the other on the belt -->
		<path
			d="M14 -54 Q26 -56 38 -48"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M14 -54 Q26 -56 38 -48"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
		<circle
			cx="40"
			cy="-47"
			r="4.5"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-16 -54 Q-22 -46 -18 -38"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M-16 -54 Q-22 -46 -18 -38"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
	{:else if pose === 'rifle'}
		<!-- a rifle held across the chest -->
		<g transform="translate(2 -50) rotate(-16)">
			<rect
				x="-14"
				y="-3.5"
				width="50"
				height="7"
				rx="2"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="34"
				y="-2"
				width="12"
				height="4"
				rx="1.5"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-18"
				y="-2"
				width="8"
				height="9"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="6"
				y="2"
				width="5"
				height="10"
				rx="1.5"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>
		<path
			d="M-14 -55 Q-2 -46 10 -48"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M-14 -55 Q-2 -46 10 -48"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
		<path
			d="M14 -55 Q4 -48 16 -44"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M14 -55 Q4 -48 16 -44"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
	{:else}
		<!-- a rolled map carried in both arms -->
		<g transform="translate(10 -46) rotate(-8)">
			<rect
				x="-20"
				y="-5"
				width="42"
				height="10"
				rx="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M-8 -5 V5 M4 -5 V5" stroke="var(--color-tie-red)" stroke-width="2.5" />
			<circle
				cx="22"
				cy="0"
				r="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
		</g>
		<path
			d="M-15 -54 Q-4 -46 0 -44"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M-15 -54 Q-4 -46 0 -44"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
		<path
			d="M15 -54 Q6 -46 2 -44"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="11"
			stroke-linecap="round"
		/>
		<path
			d="M15 -54 Q6 -46 2 -44"
			fill="none"
			stroke="var(--color-stage)"
			stroke-width="6"
			stroke-linecap="round"
		/>
	{/if}
</g>

<style>
	.squad-figure {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: squad-breathe 3.6s ease-in-out infinite;
	}

	@keyframes squad-breathe {
		50% {
			transform: translateY(-1.5px) scaleY(1.012);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.squad-figure {
			animation: none;
		}
	}
</style>
