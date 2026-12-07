<!--
	Today's twist for the running mode: a small badge the mode drops in when it opts into the
	shared daily modifiers. The hint is the tooltip; the label is the twist's name.
-->
<script lang="ts">
	import type { RunModifier, RunModifierId } from '#lib/game/runModifiers.js';
	import { m } from '#lib/paraglide/messages.js';
	import IconWand from '~icons/lucide/wand-sparkles';

	let { modifier }: { modifier: RunModifier } = $props();

	const TEXT: Record<RunModifierId, { name: () => string; hint: () => string }> = {
		'rush-hour': { name: m.modifier_rush_hour, hint: m.modifier_rush_hour_hint },
		'night-fog': { name: m.modifier_night_fog, hint: m.modifier_night_fog_hint },
		'one-crane': { name: m.modifier_one_crane, hint: m.modifier_one_crane_hint },
		'golden-cargo': { name: m.modifier_golden_cargo, hint: m.modifier_golden_cargo_hint }
	};
</script>

<div
	class="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-explosion-yellow px-2.5 py-0.5 text-xs font-bold"
	title={TEXT[modifier.id].hint()}
>
	<IconWand class="size-3.5 shrink-0" aria-hidden="true" />
	<span class="min-w-0 truncate">{m.modifier_today({ name: TEXT[modifier.id].name() })}</span>
</div>
