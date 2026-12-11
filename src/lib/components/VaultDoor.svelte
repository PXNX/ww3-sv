<!--
	The bank's circular vault door: a bolted steel rim, eight brass spokes and the turning wheel
	in the middle, with chunky hinges on one side. Purely decorative sticker art, hidden from
	screen readers; the caller decides its size.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const bolts = Array.from({ length: 12 }, (_, index) => {
		const angle = (index * Math.PI) / 6;
		return { x: 62 + 44 * Math.cos(angle), y: 60 + 44 * Math.sin(angle) };
	});
	const spokes = Array.from({ length: 8 }, (_, index) => {
		const angle = (index * Math.PI) / 4;
		return { x: 62 + 31 * Math.cos(angle), y: 60 + 31 * Math.sin(angle) };
	});
	const knobs = Array.from({ length: 4 }, (_, index) => {
		const angle = (index * Math.PI) / 2 + Math.PI / 4;
		return { x: 62 + 19 * Math.cos(angle), y: 60 + 19 * Math.sin(angle) };
	});
</script>

<svg
	viewBox="0 0 120 120"
	class="block {className}"
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	<!-- the hard ink shadow that lifts the door off the wall -->
	<circle cx="66" cy="64" r="52" fill="var(--color-ink)" />

	<!-- hinges, tucked under the rim -->
	<g fill="var(--color-sky)" stroke="var(--color-ink)" stroke-width="2.5">
		<rect x="1" y="34" width="15" height="15" rx="3" />
		<rect x="1" y="71" width="15" height="15" rx="3" />
	</g>
	<circle cx="7.5" cy="41.5" r="2.4" fill="var(--color-ink)" />
	<circle cx="7.5" cy="78.5" r="2.4" fill="var(--color-ink)" />

	<!-- the steel rim and its bolt ring -->
	<circle
		cx="62"
		cy="60"
		r="52"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="4"
	/>
	{#each bolts as bolt, index (index)}
		<circle
			cx={bolt.x}
			cy={bolt.y}
			r="3.1"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	{/each}

	<!-- the inner ring and the door face -->
	<circle
		cx="62"
		cy="60"
		r="39"
		fill="var(--color-sky)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<circle
		cx="62"
		cy="60"
		r="32"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>

	<!-- the spokes: ink outline first, brass on top -->
	{#each spokes as spoke, index (index)}
		<line x1="62" y1="60" x2={spoke.x} y2={spoke.y} stroke="var(--color-ink)" stroke-width="7" />
		<line
			x1="62"
			y1="60"
			x2={spoke.x}
			y2={spoke.y}
			stroke="var(--color-mustard)"
			stroke-width="3"
		/>
	{/each}

	<!-- the wheel and its four knobs -->
	<circle cx="62" cy="60" r="19" stroke="var(--color-ink)" stroke-width="5" />
	<circle cx="62" cy="60" r="19" stroke="var(--color-explosion-yellow)" stroke-width="2.2" />
	{#each knobs as knob, index (index)}
		<circle
			cx={knob.x}
			cy={knob.y}
			r="3.4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
	{/each}

	<!-- the hub -->
	<circle
		cx="62"
		cy="60"
		r="8.5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<circle cx="62" cy="60" r="2.6" fill="var(--color-ink)" />

	<!-- a paper highlight, as if the light came from the top left -->
	<path
		d="M31 44 Q38 26 57 20"
		stroke="var(--color-paper)"
		stroke-width="3"
		stroke-linecap="round"
		opacity="0.45"
	/>
</svg>
