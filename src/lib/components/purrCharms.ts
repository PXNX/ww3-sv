/* The icon and the words of each Purr Pentagram charm, for the picker and the row in the HUD. */
import type { Component } from 'svelte';
import type { CharmId } from '#lib/game/purrpentagram/charms.js';
import { m } from '#lib/paraglide/messages.js';
import IconBell from '~icons/lucide/bell';
import IconBrush from '~icons/lucide/brush';
import IconEye from '~icons/lucide/eye';
import IconFlame from '~icons/lucide/flame';
import IconHeart from '~icons/lucide/heart-plus';
import IconLeaf from '~icons/lucide/leaf';

const ICONS: Record<CharmId, Component<Record<string, unknown>>> = {
	brush: IconBrush,
	wax: IconFlame,
	catnip: IconLeaf,
	ninth: IconHeart,
	bell: IconBell,
	eye: IconEye
};

const TEXT: Record<CharmId, [() => string, () => string]> = {
	brush: [m.purr_charm_brush_name, m.purr_charm_brush_desc],
	wax: [m.purr_charm_wax_name, m.purr_charm_wax_desc],
	catnip: [m.purr_charm_catnip_name, m.purr_charm_catnip_desc],
	ninth: [m.purr_charm_ninth_name, m.purr_charm_ninth_desc],
	bell: [m.purr_charm_bell_name, m.purr_charm_bell_desc],
	eye: [m.purr_charm_eye_name, m.purr_charm_eye_desc]
};

export const charmIcon = (charm: CharmId) => ICONS[charm];
export const charmText = (charm: CharmId) => ({ name: TEXT[charm][0](), desc: TEXT[charm][1]() });
