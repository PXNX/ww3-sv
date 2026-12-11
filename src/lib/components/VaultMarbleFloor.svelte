<!--
	The vault's marble floor: warm checker tiles with ink grout and a few hand-drawn veins.
	Purely decorative; it stretches to whatever box the caller gives it.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
	const uid = $props.id();
</script>

<svg
	viewBox="0 0 100 100"
	preserveAspectRatio="xMidYMid slice"
	class="block {className}"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-tiles" width="25" height="16" patternUnits="userSpaceOnUse">
			<rect width="25" height="16" fill="var(--color-paper)" />
			<rect width="12.5" height="8" fill="var(--color-sand)" />
			<rect x="12.5" y="8" width="12.5" height="8" fill="var(--color-sand)" />
			<path
				d="M0 0 H25 M0 8 H25 M12.5 0 V16 M0 0 V16"
				stroke="var(--color-ink)"
				stroke-width="0.5"
				opacity="0.3"
			/>
			<path
				d="M2 13 C5 11 7 5 11 4"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.35"
				opacity="0.18"
			/>
			<path
				d="M15 14 C18 12 21 10 23 9"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.35"
				opacity="0.18"
			/>
		</pattern>
	</defs>
	<rect width="100" height="100" fill="url(#{uid}-tiles)" />
</svg>
