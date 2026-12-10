<!--
	A length of conveyor: a dark roller bed with a moving tread and a worn yellow centre line.
	It is decorative, so it is hidden from screen readers, and it stretches to whatever the grid
	gives it - a strip inside a pad or the gap between two pads. Reduced motion stops the tread.
-->
<script lang="ts">
	let {
		vertical = false,
		reverse = false,
		reducedMotion = false,
		class: className = ''
	}: {
		vertical?: boolean;
		reverse?: boolean;
		reducedMotion?: boolean;
		class?: string;
	} = $props();
</script>

<span
	class="belt {vertical ? 'belt-v' : 'belt-h'} {className}"
	class:belt-reverse={reverse}
	class:belt-calm={reducedMotion}
	aria-hidden="true"
>
	<span class="tread"></span>
</span>

<style>
	.belt {
		position: relative;
		display: block;
		overflow: hidden;
		border: 1.5px solid var(--color-ink);
		border-radius: 3px;
		background: repeating-linear-gradient(90deg, #23272d 0 4px, #343941 4px 6px), #2b3037;
	}

	.belt-h {
		width: 100%;
		height: 100%;
	}

	.belt-v {
		width: 100%;
		height: 100%;
		background: repeating-linear-gradient(180deg, #23272d 0 4px, #343941 4px 6px), #2b3037;
	}

	.tread {
		position: absolute;
		inset: 0;
		background-image: repeating-linear-gradient(
			90deg,
			transparent 0 7px,
			rgb(245 200 58 / 0.42) 7px 9px
		);
		animation: belt-run 1.1s linear infinite;
	}

	.belt-v .tread {
		background-image: repeating-linear-gradient(
			180deg,
			transparent 0 7px,
			rgb(245 200 58 / 0.42) 7px 9px
		);
		animation-name: belt-run-v;
	}

	.belt-reverse .tread {
		animation-direction: reverse;
	}

	.belt-calm .tread {
		animation: none;
	}

	@keyframes belt-run {
		to {
			background-position: 9px 0;
		}
	}

	@keyframes belt-run-v {
		to {
			background-position: 0 9px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tread {
			animation: none;
		}
	}
</style>
