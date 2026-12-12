<!--
	The sugar shack's host: a friendly moose in a red toque and an apron, standing behind the
	counter. Purely decorative: the parent SVG hides it from screen readers.
-->
<script lang="ts">
	import MapleLeaf from './MapleLeaf.svelte';

	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="maple-moose-diner {className}">
	<g stroke="var(--color-ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
		<!-- antlers -->
		<path d="M27 30 L17 12 M21 20 L11 16 M33 24 L29 8" fill="none" stroke-width="2.8" />
		<path d="M63 30 L73 12 M69 20 L79 16 M57 24 L61 8" fill="none" stroke-width="2.8" />
		<!-- ears -->
		<ellipse cx="23" cy="38" rx="7" ry="5" fill="#8a5a2b" transform="rotate(-18 23 38)" />
		<ellipse cx="67" cy="38" rx="7" ry="5" fill="#8a5a2b" transform="rotate(18 67 38)" />
		<!-- body -->
		<path d="M17 112 L17 86 Q17 64 45 64 Q73 64 73 86 L73 112 Z" fill="#6b4423" />
		<!-- the apron -->
		<path d="M31 112 L31 84 Q31 78 37 78 H53 Q59 78 59 84 L59 112 Z" fill="var(--color-paper)" />
		<path d="M37 78 L37 72 M53 78 L53 72" fill="none" stroke-width="1.6" />
		<path d="M33 92 H57" fill="none" stroke-width="1.4" opacity="0.5" />
		<g transform="translate(36 96) scale(0.7)" style:color="var(--color-tie-red)">
			<MapleLeaf />
		</g>
		<!-- bow tie -->
		<path d="M38 66 L45 70 L38 74 Z M52 66 L45 70 L52 74 Z" fill="var(--color-tie-red)" />
		<circle cx="45" cy="70" r="2" fill="var(--color-mustard)" />
		<!-- head -->
		<ellipse cx="45" cy="42" rx="22" ry="21" fill="#8a5a2b" />
		<!-- snout -->
		<ellipse cx="45" cy="58" rx="15" ry="12" fill="#a8743a" />
		<ellipse cx="45" cy="55" rx="9" ry="6" fill="#c99a5e" opacity="0.6" stroke="none" />
		<circle cx="38" cy="59" r="1.6" fill="var(--color-ink)" stroke="none" />
		<circle cx="52" cy="59" r="1.6" fill="var(--color-ink)" stroke="none" />
		<path d="M41 65 Q45 68 49 65" fill="none" stroke-width="1.8" />
		<!-- eyes -->
		<circle cx="36" cy="39" r="2.4" fill="var(--color-ink)" stroke="none" />
		<circle cx="54" cy="39" r="2.4" fill="var(--color-ink)" stroke="none" />
		<circle cx="36.7" cy="38.3" r="0.8" fill="var(--color-paper)" stroke="none" />
		<circle cx="54.7" cy="38.3" r="0.8" fill="var(--color-paper)" stroke="none" />
		<path d="M32 34 Q36 31 40 33 M50 33 Q54 31 58 34" fill="none" stroke-width="1.6" />
		<!-- toque -->
		<path d="M24 28 Q25 8 45 8 Q65 8 66 28 Z" fill="var(--color-tie-red)" />
		<path d="M23 27 Q45 22 67 27 L67 32 Q45 27 23 32 Z" fill="var(--color-paper)" />
		<circle cx="45" cy="6" r="4.2" fill="var(--color-paper)" />
		<!-- waving hand -->
		<path d="M73 88 Q80 84 82 76" fill="none" stroke-width="2.6" />
		<circle cx="83" cy="73" r="4" fill="#8a5a2b" />
	</g>
</g>

<style>
	.maple-moose-diner {
		overflow: visible;
	}
</style>
