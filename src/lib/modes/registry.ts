import type { Component } from 'svelte';
import type { SvelteHTMLElements } from 'svelte/elements';
import type { RouteId } from '$app/types';
import { m } from '#lib/paraglide/messages.js';
import type { LeaderId } from '#lib/theme/leaders.js';
import IconBlocks from '~icons/lucide/blocks';
import IconBomb from '~icons/lucide/bomb';
import IconShip from '~icons/lucide/ship';
import IconMerge from '~icons/lucide/merge';
import IconCrosshair from '~icons/lucide/crosshair';
import IconFuel from '~icons/lucide/fuel';
import IconFeather from '~icons/lucide/feather';
import IconBird from '~icons/lucide/bird';
import IconCastle from '~icons/lucide/castle';
import IconShield from '~icons/lucide/shield';
import IconParking from '~icons/lucide/square-parking';
import IconRadar from '~icons/lucide/radar';
import IconMegaphone from '~icons/lucide/megaphone';
import IconFootprints from '~icons/lucide/footprints';
import IconRoute from '~icons/lucide/route';
import IconLandmark from '~icons/lucide/landmark';
import IconCat from '~icons/lucide/cat';
import IconZap from '~icons/lucide/zap';
import IconGauge from '~icons/lucide/gauge';
import IconFlag from '~icons/lucide/flag-triangle-right';
import IconVote from '~icons/lucide/vote';
import IconAnchor from '~icons/lucide/anchor';
import IconCpu from '~icons/lucide/cpu';
import IconVault from '~icons/lucide/vault';
import IconGavel from '~icons/lucide/gavel';
import IconWind from '~icons/lucide/wind';
import IconSiren from '~icons/lucide/siren';
import IconCompass from '~icons/lucide/compass';
import IconDroplets from '~icons/lucide/droplets';
import IconDrill from '~icons/lucide/drill';
import IconSpellCheck from '~icons/lucide/spell-check';
import IconLeaf from '~icons/lucide/leaf';
import IconContainer from '~icons/lucide/container';
import IconLayers from '~icons/lucide/layers';
import IconTug from '~icons/lucide/arrow-left-right';
import IconRecycle from '~icons/lucide/recycle';
import IconSwords from '~icons/lucide/swords';
import IconRocket from '~icons/lucide/rocket';
import IconShuffle from '~icons/lucide/shuffle';
import IconMusic from '~icons/lucide/music';
import IconHandshake from '~icons/lucide/handshake';
import IconBinoculars from '~icons/lucide/binoculars';
import IconSailboat from '~icons/lucide/sailboat';
import IconFactory from '~icons/lucide/factory';
import IconTerminal from '~icons/lucide/terminal';
import IconMap from '~icons/lucide/map';
import IconTreePalm from '~icons/lucide/tree-palm';
import IconBrickWall from '~icons/lucide/brick-wall';
import IconBrainCircuit from '~icons/lucide/brain-circuit';
import IconCircuitBoard from '~icons/lucide/circuit-board';
import IconTarget from '~icons/lucide/target';
import IconOrbit from '~icons/lucide/orbit';

export type ModeId =
	| 'blocks'
	| 'minefield'
	| 'convoy'
	| 'merge'
	| 'shootdown'
	| 'pipeline'
	| 'flamingo'
	| 'fury'
	| 'chess'
	| 'dronewall'
	| 'parking'
	| 'slice'
	| 'whack'
	| 'runcomrade'
	| 'beltroad'
	| 'maze'
	| 'purrpentagram'
	| 'energiewende'
	| 'centrifuge'
	| 'venezuela'
	| 'sondage'
	| 'suez'
	| 'chipfab'
	| 'vault'
	| 'veto'
	| 'balloon'
	| 'dome'
	| 'gpsliar'
	| 'leakpatrol'
	| 'tycoon'
	| 'wordle'
	| 'maple'
	| 'rareearth'
	| 'raid'
	| 'fleethunt'
	| 'redsquare'
	| 'petrobras'
	| 'bordershift'
	| 'droneworks'
	| 'falklands'
	| 'warroom'
	| 'hackers'
	| 'recon'
	| 'shuffle'
	| 'slider'
	| 'grain'
	| 'curling'
	| 'sabotage'
	| 'killswitch'
	| 'beachhead'
	| 'alignment'
	| 'gpugrid'
	| 'feedtuner'
	| 'modelhearing'
	| 'meatgrinder'
	| 'firewall'
	| 'agifoundry'
	| 'dragonstack'
	| 'tug'
	| 'pfand'
	| 'blend'
	| 'maginot'
	| 'grove'
	| 'boxfight'
	| 'steelarena'
	| 'popthebubble';

/**
 * The design-token colours an icon tile may use. Every one is bright enough to carry the same
 * dark icon foreground (see the tile-icon rule in app.css), so no game flips to a white icon.
 */
export type TileClass =
	| 'bg-khaki'
	| 'bg-tie-red'
	| 'bg-flag-blue'
	| 'bg-skin'
	| 'bg-sky'
	| 'bg-mustard'
	| 'bg-explosion-yellow';

interface ModeBase {
	id: ModeId;
	icon: Component<SvelteHTMLElements['svg']>;
	/** Tailwind background class for the icon tile, from the design tokens */
	tileClass: TileClass;
	/**
	 * The leaders (one per country) this game features. Their flags go on the start-screen card,
	 * tapping one in the lineup filters to the games that list it, and the first one is the
	 * character that reacts on the result sheet. Empty for games that feature no country.
	 */
	leaders: readonly LeaderId[];
	name: () => string;
	description: () => string;
}

/**
 * A mode becomes tappable by switching it to { status: 'playable', href: '/play/<id>' };
 * the href is type-checked against the routes that actually exist.
 */
export type GameMode = ModeBase &
	({ status: 'coming-soon' } | { status: 'playable'; href: RouteId });

/** Single list of game modes; the start screen renders from it (requirements Section 19) */
export const MODES: readonly GameMode[] = [
	{
		id: 'blocks',
		status: 'playable',
		href: '/play/blocks',
		icon: IconBlocks,
		tileClass: 'bg-khaki',
		leaders: ['trump'],
		name: m.mode_blocks_name,
		description: m.mode_blocks_description
	},
	{
		id: 'minefield',
		status: 'playable',
		href: '/play/minefield',
		icon: IconBomb,
		tileClass: 'bg-tie-red',
		leaders: ['trump', 'khamenei'],
		name: m.mode_minefield_name,
		description: m.mode_minefield_description
	},
	{
		id: 'convoy',
		status: 'playable',
		href: '/play/convoy',
		icon: IconShip,
		tileClass: 'bg-flag-blue',
		leaders: ['trump', 'putin'],
		name: m.mode_convoy_name,
		description: m.mode_convoy_description
	},
	{
		id: 'merge',
		status: 'playable',
		href: '/play/merge',
		icon: IconMerge,
		tileClass: 'bg-skin',
		leaders: ['trump'],
		name: m.mode_merge_name,
		description: m.mode_merge_description
	},
	{
		id: 'shootdown',
		status: 'playable',
		href: '/play/shootdown',
		icon: IconCrosshair,
		tileClass: 'bg-sky',
		leaders: ['zelensky', 'khamenei'],
		name: m.mode_shootdown_name,
		description: m.mode_shootdown_description
	},
	{
		id: 'pipeline',
		status: 'playable',
		href: '/play/pipeline',
		icon: IconFuel,
		tileClass: 'bg-mustard',
		leaders: ['mbs'],
		name: m.mode_pipeline_name,
		description: m.mode_pipeline_description
	},
	{
		id: 'flamingo',
		status: 'playable',
		href: '/play/flamingo',
		icon: IconFeather,
		tileClass: 'bg-skin',
		leaders: ['zelensky', 'putin'],
		name: m.mode_flamingo_name,
		description: m.mode_flamingo_description
	},
	{
		id: 'fury',
		status: 'playable',
		href: '/play/fury',
		icon: IconBird,
		tileClass: 'bg-explosion-yellow',
		leaders: ['zelensky', 'putin'],
		name: m.mode_fury_name,
		description: m.mode_fury_description
	},
	{
		id: 'chess',
		status: 'playable',
		href: '/play/chess',
		icon: IconCastle,
		tileClass: 'bg-sky',
		leaders: ['zelensky', 'putin'],
		name: m.mode_chess_name,
		description: m.mode_chess_description
	},
	{
		id: 'dronewall',
		status: 'playable',
		href: '/play/dronewall',
		icon: IconShield,
		tileClass: 'bg-khaki',
		leaders: ['zelensky', 'putin'],
		name: m.mode_dronewall_name,
		description: m.mode_dronewall_description
	},
	{
		id: 'parking',
		status: 'playable',
		href: '/play/parking',
		icon: IconParking,
		tileClass: 'bg-sky',
		leaders: ['erdogan', 'mbs'],
		name: m.mode_parking_name,
		description: m.mode_parking_description
	},
	{
		id: 'slice',
		status: 'playable',
		href: '/play/slice',
		icon: IconRadar,
		tileClass: 'bg-tie-red',
		leaders: ['netanyahu', 'zelensky'],
		name: m.mode_slice_name,
		description: m.mode_slice_description
	},
	{
		id: 'whack',
		status: 'playable',
		href: '/play/whack',
		icon: IconMegaphone,
		tileClass: 'bg-explosion-yellow',
		leaders: ['xi'],
		name: m.mode_whack_name,
		description: m.mode_whack_description
	},
	{
		id: 'runcomrade',
		status: 'playable',
		href: '/play/runcomrade',
		icon: IconFootprints,
		tileClass: 'bg-mustard',
		leaders: ['kim'],
		name: m.mode_runcomrade_name,
		description: m.mode_runcomrade_description
	},
	{
		id: 'beltroad',
		status: 'playable',
		href: '/play/beltroad',
		icon: IconRoute,
		tileClass: 'bg-skin',
		leaders: ['xi', 'modi'],
		name: m.mode_beltroad_name,
		description: m.mode_beltroad_description
	},
	{
		id: 'maze',
		status: 'playable',
		href: '/play/maze',
		icon: IconLandmark,
		tileClass: 'bg-khaki',
		leaders: ['merz'],
		name: m.mode_maze_name,
		description: m.mode_maze_description
	},
	{
		id: 'purrpentagram',
		status: 'playable',
		href: '/play/purrpentagram',
		icon: IconCat,
		tileClass: 'bg-tie-red',
		leaders: [],
		name: m.mode_purrpentagram_name,
		description: m.mode_purrpentagram_description
	},
	{
		id: 'energiewende',
		status: 'playable',
		href: '/play/energiewende',
		icon: IconZap,
		tileClass: 'bg-explosion-yellow',
		leaders: ['merz', 'macron'],
		name: m.mode_energiewende_name,
		description: m.mode_energiewende_description
	},
	{
		id: 'centrifuge',
		status: 'playable',
		href: '/play/centrifuge',
		icon: IconGauge,
		tileClass: 'bg-sky',
		leaders: [],
		name: m.mode_centrifuge_name,
		description: m.mode_centrifuge_description
	},
	{
		id: 'venezuela',
		status: 'playable',
		href: '/play/venezuela',
		icon: IconFlag,
		tileClass: 'bg-mustard',
		leaders: ['maduro', 'trump'],
		name: m.mode_venezuela_name,
		description: m.mode_venezuela_description
	},
	{
		id: 'sondage',
		status: 'playable',
		href: '/play/sondage',
		icon: IconVote,
		tileClass: 'bg-flag-blue',
		leaders: ['macron'],
		name: m.mode_sondage_name,
		description: m.mode_sondage_description
	},
	{
		id: 'suez',
		status: 'playable',
		href: '/play/suez',
		icon: IconAnchor,
		tileClass: 'bg-khaki',
		leaders: ['modi', 'starmer'],
		name: m.mode_suez_name,
		description: m.mode_suez_description
	},
	{
		id: 'chipfab',
		status: 'playable',
		href: '/play/chipfab',
		icon: IconCpu,
		tileClass: 'bg-sky',
		leaders: ['huang', 'altman', 'musk', 'zuckerberg'],
		name: m.mode_chipfab_name,
		description: m.mode_chipfab_description
	},
	{
		id: 'vault',
		status: 'playable',
		href: '/play/vault',
		icon: IconVault,
		tileClass: 'bg-explosion-yellow',
		leaders: ['merz', 'macron'],
		name: m.mode_vault_name,
		description: m.mode_vault_description
	},
	{
		id: 'veto',
		status: 'playable',
		href: '/play/veto',
		icon: IconGavel,
		tileClass: 'bg-flag-blue',
		leaders: ['trump', 'macron', 'xi', 'putin'],
		name: m.mode_veto_name,
		description: m.mode_veto_description
	},
	{
		id: 'balloon',
		status: 'playable',
		href: '/play/balloon',
		icon: IconWind,
		tileClass: 'bg-sky',
		leaders: ['xi', 'trump'],
		name: m.mode_balloon_name,
		description: m.mode_balloon_description
	},
	{
		id: 'dome',
		status: 'playable',
		href: '/play/dome',
		icon: IconSiren,
		tileClass: 'bg-mustard',
		leaders: ['netanyahu'],
		name: m.mode_dome_name,
		description: m.mode_dome_description
	},
	{
		id: 'gpsliar',
		status: 'playable',
		href: '/play/gpsliar',
		icon: IconCompass,
		tileClass: 'bg-flag-blue',
		leaders: ['putin', 'zelensky'],
		name: m.mode_gpsliar_name,
		description: m.mode_gpsliar_description
	},
	{
		id: 'leakpatrol',
		status: 'playable',
		href: '/play/leakpatrol',
		icon: IconDroplets,
		tileClass: 'bg-flag-blue',
		leaders: ['trump'],
		name: m.mode_leakpatrol_name,
		description: m.mode_leakpatrol_description
	},
	{
		id: 'tycoon',
		status: 'playable',
		href: '/play/tycoon',
		icon: IconDrill,
		tileClass: 'bg-tie-red',
		leaders: ['mbs', 'trump'],
		name: m.mode_tycoon_name,
		description: m.mode_tycoon_description
	},
	{
		id: 'wordle',
		status: 'playable',
		href: '/play/wordle',
		icon: IconSpellCheck,
		tileClass: 'bg-khaki',
		leaders: [],
		name: m.mode_wordle_name,
		description: m.mode_wordle_description
	},
	{
		id: 'maple',
		status: 'playable',
		href: '/play/maple',
		icon: IconLeaf,
		tileClass: 'bg-mustard',
		leaders: ['trump'],
		name: m.mode_maple_name,
		description: m.mode_maple_description
	},
	{
		id: 'rareearth',
		status: 'playable',
		href: '/play/rareearth',
		icon: IconContainer,
		tileClass: 'bg-skin',
		leaders: ['xi', 'modi'],
		name: m.mode_rareearth_name,
		description: m.mode_rareearth_description
	},
	{
		id: 'raid',
		status: 'playable',
		href: '/play/raid',
		icon: IconSwords,
		tileClass: 'bg-tie-red',
		leaders: ['zelensky', 'putin'],
		name: m.mode_raid_name,
		description: m.mode_raid_description
	},
	{
		id: 'fleethunt',
		status: 'playable',
		href: '/play/fleethunt',
		icon: IconRocket,
		tileClass: 'bg-flag-blue',
		leaders: ['zelensky', 'putin'],
		name: m.mode_fleethunt_name,
		description: m.mode_fleethunt_description
	},
	{
		id: 'redsquare',
		status: 'playable',
		href: '/play/redsquare',
		icon: IconMusic,
		tileClass: 'bg-tie-red',
		leaders: ['putin'],
		name: m.mode_redsquare_name,
		description: m.mode_redsquare_description
	},
	{
		id: 'petrobras',
		status: 'playable',
		href: '/play/petrobras',
		icon: IconHandshake,
		tileClass: 'bg-mustard',
		leaders: ['lula', 'zuckerberg'],
		name: m.mode_petrobras_name,
		description: m.mode_petrobras_description
	},
	{
		id: 'bordershift',
		status: 'playable',
		href: '/play/bordershift',
		icon: IconBinoculars,
		tileClass: 'bg-mustard',
		leaders: ['tusk', 'zelensky', 'putin'],
		name: m.mode_bordershift_name,
		description: m.mode_bordershift_description
	},
	{
		id: 'droneworks',
		status: 'playable',
		href: '/play/droneworks',
		icon: IconFactory,
		tileClass: 'bg-mustard',
		leaders: ['zelensky', 'putin'],
		name: m.mode_droneworks_name,
		description: m.mode_droneworks_description
	},
	{
		id: 'falklands',
		status: 'playable',
		href: '/play/falklands',
		icon: IconSailboat,
		tileClass: 'bg-sky',
		leaders: ['starmer', 'milei'],
		name: m.mode_falklands_name,
		description: m.mode_falklands_description
	},
	{
		id: 'warroom',
		status: 'playable',
		href: '/play/warroom',
		icon: IconMap,
		tileClass: 'bg-khaki',
		leaders: ['merz', 'macron'],
		name: m.mode_warroom_name,
		description: m.mode_warroom_description
	},
	{
		id: 'hackers',
		status: 'playable',
		href: '/play/hackers',
		icon: IconTerminal,
		tileClass: 'bg-tie-red',
		leaders: ['kim'],
		name: m.mode_hackers_name,
		description: m.mode_hackers_description
	},
	{
		id: 'recon',
		status: 'playable',
		href: '/play/recon',
		icon: IconRadar,
		tileClass: 'bg-khaki',
		leaders: ['musk'],
		name: m.mode_recon_name,
		description: m.mode_recon_description
	},
	{
		id: 'shuffle',
		status: 'playable',
		href: '/play/shuffle',
		icon: IconShuffle,
		tileClass: 'bg-khaki',
		leaders: ['musk'],
		name: m.mode_shuffle_name,
		description: m.mode_shuffle_description
	},
	{
		id: 'slider',
		status: 'playable',
		href: '/play/slider',
		icon: IconVote,
		tileClass: 'bg-mustard',
		leaders: ['musk'],
		name: m.mode_slider_name,
		description: m.mode_slider_description
	},
	{
		id: 'grain',
		status: 'playable',
		href: '/play/grain',
		icon: IconDroplets,
		tileClass: 'bg-flag-blue',
		leaders: ['musk'],
		name: m.mode_grain_name,
		description: m.mode_grain_description
	},
	{
		id: 'curling',
		status: 'playable',
		href: '/play/curling',
		icon: IconFeather,
		tileClass: 'bg-sky',
		leaders: ['musk'],
		name: m.mode_curling_name,
		description: m.mode_curling_description
	},
	{
		id: 'sabotage',
		status: 'playable',
		href: '/play/sabotage',
		icon: IconSwords,
		tileClass: 'bg-tie-red',
		leaders: ['musk'],
		name: m.mode_sabotage_name,
		description: m.mode_sabotage_description
	},
	{
		id: 'killswitch',
		status: 'playable',
		href: '/play/killswitch',
		icon: IconRocket,
		tileClass: 'bg-tie-red',
		leaders: ['musk'],
		name: m.mode_killswitch_name,
		description: m.mode_killswitch_description
	},
	{
		id: 'beachhead',
		status: 'playable',
		href: '/play/beachhead',
		icon: IconTreePalm,
		tileClass: 'bg-flag-blue',
		leaders: ['maduro'],
		name: m.mode_beachhead_name,
		description: m.mode_beachhead_description
	},
	{
		id: 'alignment',
		status: 'playable',
		href: '/play/alignment',
		icon: IconCpu,
		tileClass: 'bg-sky',
		leaders: ['altman', 'amodei'],
		name: m.mode_alignment_name,
		description: m.mode_alignment_description
	},
	{
		id: 'gpugrid',
		status: 'playable',
		href: '/play/gpugrid',
		icon: IconCpu,
		tileClass: 'bg-mustard',
		leaders: ['huang'],
		name: m.mode_gpugrid_name,
		description: m.mode_gpugrid_description
	},
	{
		id: 'feedtuner',
		status: 'playable',
		href: '/play/feedtuner',
		icon: IconMegaphone,
		tileClass: 'bg-flag-blue',
		leaders: ['zuckerberg'],
		name: m.mode_feedtuner_name,
		description: m.mode_feedtuner_description
	},
	{
		id: 'modelhearing',
		status: 'playable',
		href: '/play/modelhearing',
		icon: IconLandmark,
		tileClass: 'bg-explosion-yellow',
		leaders: ['amodei', 'huang', 'xi'],
		name: m.mode_modelhearing_name,
		description: m.mode_modelhearing_description
	},
	{
		id: 'meatgrinder',
		status: 'playable',
		href: '/play/meatgrinder',
		icon: IconSwords,
		tileClass: 'bg-tie-red',
		leaders: ['putin', 'zelensky'],
		name: m.mode_meatgrinder_name,
		description: m.mode_meatgrinder_description
	},
	{
		id: 'firewall',
		status: 'playable',
		href: '/play/firewall',
		icon: IconBrickWall,
		tileClass: 'bg-tie-red',
		leaders: ['huang', 'xi', 'trump'],
		name: m.mode_firewall_name,
		description: m.mode_firewall_description
	},
	{
		id: 'agifoundry',
		status: 'playable',
		href: '/play/agifoundry',
		icon: IconBrainCircuit,
		tileClass: 'bg-sky',
		leaders: ['huang', 'altman', 'musk'],
		name: m.mode_agifoundry_name,
		description: m.mode_agifoundry_description
	},
	{
		id: 'dragonstack',
		status: 'playable',
		href: '/play/dragonstack',
		icon: IconContainer,
		tileClass: 'bg-tie-red',
		leaders: ['xi'],
		name: m.mode_dragonstack_name,
		description: m.mode_dragonstack_description
	},
	{
		id: 'tug',
		status: 'playable',
		href: '/play/tug',
		icon: IconTug,
		tileClass: 'bg-flag-blue',
		leaders: ['putin', 'zelensky'],
		name: m.mode_tug_name,
		description: m.mode_tug_description
	},
	{
		id: 'pfand',
		status: 'playable',
		href: '/play/pfand',
		icon: IconRecycle,
		tileClass: 'bg-khaki',
		leaders: ['merz'],
		name: m.mode_pfand_name,
		description: m.mode_pfand_description
	},
	{
		id: 'blend',
		status: 'playable',
		href: '/play/blend',
		icon: IconFuel,
		tileClass: 'bg-mustard',
		leaders: ['maduro'],
		name: m.mode_blend_name,
		description: m.mode_blend_description
	},
	{
		id: 'maginot',
		status: 'playable',
		href: '/play/maginot',
		icon: IconCastle,
		tileClass: 'bg-sky',
		leaders: ['macron'],
		name: m.mode_maginot_name,
		description: m.mode_maginot_description
	},
	{
		id: 'grove',
		status: 'playable',
		href: '/play/grove',
		icon: IconCircuitBoard,
		tileClass: 'bg-khaki',
		leaders: [],
		name: m.mode_grove_name,
		description: m.mode_grove_description
	},
	{
		id: 'boxfight',
		status: 'playable',
		href: '/play/boxfight',
		icon: IconSwords,
		tileClass: 'bg-tie-red',
		leaders: [],
		name: m.mode_boxfight_name,
		description: m.mode_boxfight_description
	},
	{
		id: 'steelarena',
		status: 'playable',
		href: '/play/steelarena',
		icon: IconTarget,
		tileClass: 'bg-khaki',
		leaders: ['zelensky', 'putin'],
		name: m.mode_steelarena_name,
		description: m.mode_steelarena_description
	},
	{
		id: 'popthebubble',
		status: 'playable',
		href: '/play/popthebubble',
		icon: IconOrbit,
		tileClass: 'bg-sky',
		leaders: ['altman', 'amodei', 'huang'],
		name: m.mode_popthebubble_name,
		description: m.mode_popthebubble_description
	}
];

export function modeById(id: ModeId): GameMode {
	const mode = MODES.find((candidate) => candidate.id === id);
	if (!mode) throw new Error(`Unknown mode: ${id}`);
	return mode;
}

/** The modes that feature a leader, in registry order */
export function modesFeaturing(leader: LeaderId): readonly GameMode[] {
	return MODES.filter((mode) => mode.leaders.includes(leader));
}
