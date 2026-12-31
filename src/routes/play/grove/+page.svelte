<!--
	Silicon Grove: one big map with the world's chip regions on it, walked like the raid map.
	Graphics cards grow in their region, rarer ones deeper in and at night or in bad weather;
	walk up to one and cut it out in the cutting minigame. Days and nights pass, the weather
	drifts, and Jensen's ghost jacket now and then drifts through the grove raising the mutation
	odds. A card goes into the index, its coins into the bank for upgrades.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import GroveHardwareCard from '#lib/components/GroveHardwareCard.svelte';
	import GroveCabinScene from '#lib/components/GroveCabinScene.svelte';
	import GroveSiliconScene from '#lib/components/GroveSiliconScene.svelte';
	import TutorialModal from '#lib/components/TutorialModal.svelte';
	import RotateHint from '#lib/components/RotateHint.svelte';
	import CoopJoinButton from '#lib/components/CoopJoinButton.svelte';
	import SquadSheet from '#lib/components/SquadSheet.svelte';
	import { squad } from '#lib/stores/squad.svelte.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import {
		CARDS,
		RARITY_SPECS,
		REGIONS,
		cardById,
		cardsOf,
		mutationById,
		rarityIndex,
		regionById,
		type CardKind,
		type DayPhase,
		type RegionId,
		type Weather
	} from '#lib/game/grove/cards.js';
	import {
		BOOSTERS,
		BOOSTER_RECIPES,
		canCraft,
		recipeProgress,
		type BoosterId
	} from '#lib/game/grove/boosters.js';
	import { freeSlot, homeServerPower } from '#lib/game/grove/homeServer.js';
	import { pickInteractTarget } from '#lib/game/grove/interact.js';
	import { drawGrove, type GroveArt } from '#lib/game/grove/render.js';
	import {
		PORTALS,
		REGION_AREAS,
		TERRAIN,
		WORLD_HEIGHT,
		WORLD_WIDTH,
		gearOf,
		regionAt,
		type SiteKind
	} from '#lib/game/grove/world.js';
	import {
		GROVE_WORLDS,
		isRegionOpen,
		isWorldOpen,
		worldById,
		worldOfRegion,
		worldProgress,
		type GroveWorldId,
		type GroveWorldNameKey
	} from '#lib/game/grove/worlds.js';
	import type { HiddenId } from '#lib/game/grove/hidden.js';
	import {
		NPCS,
		QUESTS,
		UPGRADE_GATES,
		isActive,
		isReady,
		npcById,
		npcMark,
		questById,
		questOf,
		questProgress,
		questTarget,
		upgradeLock,
		type NpcId,
		type Quest,
		type QuestId,
		type UpgradeGate
	} from '#lib/game/grove/quests.js';
	import {
		BACKPACK_SLOTS,
		CARRY_BASE,
		LENS_SLOW,
		LIGHT_RADII,
		SCREWDRIVER_LUCK,
		SCREWDRIVER_WIDE,
		UPGRADE_MAX,
		carryCap,
		lightRadius,
		regionReward,
		streakMultiplier,
		upgradeCost,
		type Grade,
		type UpgradeKind
	} from '#lib/game/grove/state.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { openTelegramLink, telegramAppLink, telegramShareUrl } from '#lib/services/telegram.js';
	import { GROVE_INVITE_EVENT, groveStartParam } from '#lib/services/groveWorld.js';
	import { createRestingLoop } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { GroveGame } from '#lib/stores/groveGame.svelte.js';
	import IconCloudFog from '~icons/lucide/cloud-fog';
	import IconCloudRain from '~icons/lucide/cloud-rain';
	import IconMoon from '~icons/lucide/moon';
	import IconShirt from '~icons/lucide/shirt';
	import IconSun from '~icons/lucide/sun';
	import IconSunrise from '~icons/lucide/sunrise';
	import IconSunset from '~icons/lucide/sunset';
	import IconUsers from '~icons/lucide/users';
	import IconUsersRound from '~icons/lucide/users-round';
	import IconX from '~icons/lucide/x';
	import IconScroll from '~icons/lucide/scroll-text';
	import IconLock from '~icons/lucide/lock';
	import IconLockOpen from '~icons/lucide/lock-open';
	import IconStar from '~icons/lucide/star';
	import IconServer from '~icons/lucide/server';
	import IconHand from '~icons/lucide/hand';
	import IconCpu from '~icons/lucide/cpu';
	import IconMapPin from '~icons/lucide/map-pin';
	import IconMountain from '~icons/lucide/mountain';
	import IconZap from '~icons/lucide/zap';
	import IconMagnet from '~icons/lucide/magnet';
	import IconTimer from '~icons/lucide/timer';
	import IconPackage from '~icons/lucide/package';

	const avatarState = avatar();
	const account = telegram();
	/** The player level from the career profile, the one the start screen shows */
	const playerLevel = $derived(career().level);
	const game = new GroveGame({ playerLevel: career().level });

	let canvas = $state<HTMLCanvasElement>();
	let context: CanvasRenderingContext2D | null = null;
	let jacket: HTMLImageElement | null = null;
	let view = { width: 0, height: 0 };
	let showIndex = $state(false);
	/** The controls walkthrough, shown once on this device */
	let showTutorial = $state(false);
	/**
	 * The panel open: a site (store, scrapyard, datacenter), the shared world, the portal network,
	 * a techbro's talk or the quest log
	 */
	let panel = $state<
		SiteKind | 'friends' | 'portal' | 'npc' | 'quests' | 'backpack' | 'server' | null
	>(null);
	/** The techbro being talked to, and the errands that talk just settled */
	let talkingTo = $state<NpcId | null>(null);
	let delivered = $state(false);
	/** The room code being typed, and what the last join said */
	let roomCode = $state('');
	let joining = $state(false);
	let joinFailed = $state(false);
	/** The coins of the last sale, shown in the scrapyard and datacenter */
	let lastSale = $state<number | null>(null);
	/** The region the player just walked into, shown as a banner for a moment */
	let regionBanner = $state<{ name: string; opened: boolean } | null>(null);
	let bannerTimer: ReturnType<typeof setTimeout> | undefined;
	/** The cave hint just shown, and its timer */
	let caveBanner = $state<'entered' | 'left' | null>(null);
	let caveTimer: ReturnType<typeof setTimeout> | undefined;
	let shownLayer: 'surface' | 'underground' = game.layer;

	const look = $derived(avatarState.shown);

	// The career level is what opens worlds: the grove follows it and keeps no copy of its own
	$effect(() => {
		game.setPlayerLevel(playerLevel);
	});

	const WEATHER_ICON = { clear: IconSun, rain: IconCloudRain, fog: IconCloudFog };
	const PHASE_ICON: Record<DayPhase, typeof IconSun> = {
		dawn: IconSunrise,
		day: IconSun,
		dusk: IconSunset,
		night: IconMoon
	};
	const weatherLabel = (weather: Weather) =>
		({ clear: m.grove_weather_clear, rain: m.grove_weather_rain, fog: m.grove_weather_fog })[
			weather
		]();
	const weatherEffect = (weather: Weather) =>
		({
			clear: m.grove_weather_clear_effect,
			rain: m.grove_weather_rain_effect,
			fog: m.grove_weather_fog_effect
		})[weather]();
	const phaseLabel = (phase: DayPhase) =>
		({
			dawn: m.grove_phase_dawn,
			day: m.grove_phase_day,
			dusk: m.grove_phase_dusk,
			night: m.grove_phase_night
		})[phase]();
	const regionName = (region: RegionId) =>
		({
			valley: m.grove_region_valley_name,
			strait: m.grove_region_strait_name,
			market: m.grove_region_market_name,
			dresden: m.grove_region_dresden_name,
			orinoco: m.grove_region_orinoco_name,
			groom: m.grove_region_groom_name
		})[region]();
	const regionDesc = (region: RegionId) =>
		({
			valley: m.grove_region_valley_desc,
			strait: m.grove_region_strait_desc,
			market: m.grove_region_market_desc,
			dresden: m.grove_region_dresden_desc,
			orinoco: m.grove_region_orinoco_desc,
			groom: m.grove_region_groom_desc
		})[region]();
	const WORLD_NAME: Record<GroveWorldNameKey, () => string> = {
		grove_gate_world_home: m.grove_gate_world_home,
		grove_gate_world_coast: m.grove_gate_world_coast,
		grove_gate_world_belt: m.grove_gate_world_belt,
		grove_gate_world_frontier: m.grove_gate_world_frontier
	};
	const worldName = (id: GroveWorldId) => WORLD_NAME[worldById(id).nameKey]();

	// --- The techbros and their quests ------------------------------------------------------------

	const NPC_NAME: Record<NpcId, () => string> = {
		altman: m.leader_altman_name,
		huang: m.leader_huang_name,
		alice: m.firewall_alice_name,
		amodei: m.leader_amodei_name,
		zuckerberg: m.leader_zuckerberg_name,
		musk: m.leader_musk_name
	};
	const npcName = (id: NpcId) => NPC_NAME[id]();
	const NPC_HELLO: Record<NpcId, () => string> = {
		altman: m.grove_npc_altman_hello,
		huang: m.grove_npc_huang_hello,
		alice: m.grove_npc_alice_hello,
		amodei: m.grove_npc_amodei_hello,
		zuckerberg: m.grove_npc_zuckerberg_hello,
		musk: m.grove_npc_musk_hello
	};
	const QUEST_TEXT: Record<QuestId, { title: () => string; ask: () => string }> = {
		'altman-first': {
			title: m.grove_quest_altman_first_title,
			ask: m.grove_quest_altman_first_ask
		},
		'altman-scale': {
			title: m.grove_quest_altman_scale_title,
			ask: m.grove_quest_altman_scale_ask
		},
		'huang-night': { title: m.grove_quest_huang_night_title, ask: m.grove_quest_huang_night_ask },
		'huang-perfect': {
			title: m.grove_quest_huang_perfect_title,
			ask: m.grove_quest_huang_perfect_ask
		},
		'alice-errand': {
			title: m.grove_quest_alice_errand_title,
			ask: m.grove_quest_alice_errand_ask
		},
		'alice-mutant': {
			title: m.grove_quest_alice_mutant_title,
			ask: m.grove_quest_alice_mutant_ask
		},
		'amodei-safety': {
			title: m.grove_quest_amodei_safety_title,
			ask: m.grove_quest_amodei_safety_ask
		},
		'zuck-tour': { title: m.grove_quest_zuck_tour_title, ask: m.grove_quest_zuck_tour_ask },
		'musk-rare': { title: m.grove_quest_musk_rare_title, ask: m.grove_quest_musk_rare_ask },
		'altman-agi': { title: m.grove_quest_altman_agi_title, ask: m.grove_quest_altman_agi_ask },
		'altman-drawing': {
			title: m.grove_quest_altman_drawing_title,
			ask: m.grove_quest_altman_drawing_ask
		},
		'huang-card': { title: m.grove_quest_huang_card_title, ask: m.grove_quest_huang_card_ask },
		'alice-letter': {
			title: m.grove_quest_alice_letter_title,
			ask: m.grove_quest_alice_letter_ask
		},
		'musk-poem': { title: m.grove_quest_musk_poem_title, ask: m.grove_quest_musk_poem_ask }
	};
	const questTitle = (id: QuestId) => QUEST_TEXT[id].title();
	/** The gear a quest opens in the shop, if any */
	const questUnlocks = (id: QuestId) => {
		const gate = UPGRADE_GATES.find((entry) => entry.quest === id);
		return gate ? UPGRADES.find((upgrade) => upgrade.kind === gate.kind)!.name() : null;
	};
	/** Quests taken and not handed in yet, the ones ready to hand in first */
	const runningQuests = $derived(
		QUESTS.filter((quest) => isActive(save, quest.id)).sort(
			(a, b) => Number(isReady(save, b)) - Number(isReady(save, a))
		)
	);
	const readyCount = $derived(runningQuests.filter((quest) => isReady(save, quest)).length);
	/** Each techbro's portrait, drawn on the map once loaded */
	const portraits = new Map<NpcId, HTMLImageElement>();

	function talkTo(id: NpcId) {
		talkingTo = id;
		delivered = game.talk(id).length > 0;
		openPanel('npc');
	}

	/** Opens whatever the Interact target is: a card in reach, shop, techbro, portal or lost thing */
	function useNearby() {
		if (harvest || game.found) return;
		const target = interactTarget;
		if (!target) return;
		if (target.kind === 'harvest') game.harvestNearby();
		else if (target.kind === 'site') openPanel(target.site.kind);
		else if (target.kind === 'npc') talkTo(target.npc.npc.id);
		else if (target.kind === 'portal') openPanel('portal');
		else game.findNearby();
	}

	function travel(region: RegionId) {
		if (game.travel(region)) panel = null;
	}

	/** What a town's portal offers right now, for its label */
	function portalLabel(region: RegionId): string {
		if (!isRegionOpen(region, playerLevel)) {
			return m.grove_gate_required({ level: worldOfRegion(region).requiredLevel });
		}
		if (game.portal?.region === region) return m.grove_portal_here();
		return save.visited.includes(region) ? m.grove_portal_travel() : m.grove_portal_locked();
	}

	/** The whole badge of a town's portal: its shape plus the here, open or locked colours */
	function portalBadge(region: RegionId): string {
		const base =
			'grid size-8 place-items-center rounded-full border-2 border-ink shadow-[2px_2px_0_var(--color-ink)]';
		if (game.portal?.region === region) return `${base} bg-[#3b2b6e] text-paper`;
		return save.visited.includes(region) && isRegionOpen(region, playerLevel)
			? `${base} bg-explosion-yellow`
			: `${base} bg-sand text-ink/50`;
	}

	/** The gate line of a locked world: its name and the level it wants */
	function gateLine(region: RegionId): string {
		const world = worldOfRegion(region);
		return `${worldName(world.id)} · ${m.grove_gate_required({ level: world.requiredLevel })}`;
	}

	// The banner of a town walked into, and the news when that opened its portal
	$effect(() => {
		const entered = game.entered;
		if (!entered) return;
		regionBanner = { name: regionName(entered.region), opened: entered.opened };
		clearTimeout(bannerTimer);
		bannerTimer = setTimeout(() => (regionBanner = null), entered.opened ? 3200 : 2200);
	});

	// A mate was first to the card being cut: one line over the map, then gone
	let takenBanner = $state(false);
	let takenTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		if (!game.coopNotice) return;
		takenBanner = true;
		clearTimeout(takenTimer);
		takenTimer = setTimeout(() => (takenBanner = false), 2600);
	});

	// The squad: the sheet to form one, and the mates sharing this world right now
	let squadOpen = $state(false);
	const mateNames = $derived(game.coop.peers.map((id) => game.coop.nameOf(id)).join(', '));

	// A shared squad link opened this page: open the sheet with the join offer
	$effect(() => {
		if (squad().joinCode) squadOpen = true;
	});

	function closeSquad() {
		squadOpen = false;
		squad().dismissJoin();
	}

	// A cave entered or left: one line over the map, then gone
	$effect(() => {
		const layer = game.layer;
		if (layer === shownLayer) return;
		shownLayer = layer;
		caveBanner = layer === 'underground' ? 'entered' : 'left';
		clearTimeout(caveTimer);
		caveTimer = setTimeout(() => (caveBanner = null), 2600);
	});

	const GRADE_LABEL: Record<Grade, () => string> = {
		rough: m.grove_grade_rough,
		good: m.grove_grade_good,
		perfect: m.grove_grade_perfect
	};
	const RARITY_LABEL = {
		common: m.grove_rarity_common,
		uncommon: m.grove_rarity_uncommon,
		rare: m.grove_rarity_rare,
		epic: m.grove_rarity_epic,
		legendary: m.grove_rarity_legendary,
		mythic: m.grove_rarity_mythic
	};
	const MUTATION_LABEL = {
		golden: m.grove_mutation_golden,
		crystal: m.grove_mutation_crystal,
		prismatic: m.grove_mutation_prismatic,
		luminous: m.grove_mutation_luminous,
		soaked: m.grove_mutation_soaked,
		misty: m.grove_mutation_misty
	};
	const KIND_LABEL: Record<CardKind, () => string> = {
		gpu: m.grove_kind_gpu,
		cpu: m.grove_kind_cpu,
		ram: m.grove_kind_ram,
		ssd: m.grove_kind_ssd,
		psu: m.grove_kind_psu,
		board: m.grove_kind_board
	};
	const BOOSTER_TEXT: Record<
		BoosterId,
		{ name: () => string; desc: () => string; icon: typeof IconSun }
	> = {
		overclock: {
			name: m.grove_booster_overclock,
			desc: m.grove_booster_overclock_desc,
			icon: IconZap
		},
		magnetize: {
			name: m.grove_booster_magnetize,
			desc: m.grove_booster_magnetize_desc,
			icon: IconMagnet
		},
		'steady-hands': {
			name: m.grove_booster_steady_hands,
			desc: m.grove_booster_steady_hands_desc,
			icon: IconHand
		},
		'quick-grow': {
			name: m.grove_booster_quick_grow,
			desc: m.grove_booster_quick_grow_desc,
			icon: IconTimer
		}
	};
	const boosterSeconds = (id: BoosterId) => Math.ceil((save.boosters[id] ?? 0) / 1000);
	/** One line of a recipe, with what the rack already has for it */
	const recipeLine = (cost: { kind?: CardKind; rarity?: string; count: number }, have: number) => {
		const what = cost.kind
			? KIND_LABEL[cost.kind]()
			: RARITY_LABEL[cost.rarity as keyof typeof RARITY_LABEL]();
		return cost.kind
			? m.grove_booster_need_kind({ count: cost.count, kind: what, have })
			: m.grove_booster_need_rarity({ count: cost.count, rarity: what, have });
	};

	const UPGRADES: { kind: UpgradeKind; name: () => string; desc: () => string }[] = [
		{ kind: 'lens', name: m.grove_upgrade_lens, desc: m.grove_upgrade_lens_desc },
		{
			kind: 'screwdriver',
			name: m.grove_upgrade_screwdriver,
			desc: m.grove_upgrade_screwdriver_desc
		},
		{ kind: 'backpack', name: m.grove_upgrade_backpack, desc: m.grove_upgrade_backpack_desc },
		{ kind: 'scanner', name: m.grove_upgrade_scanner, desc: m.grove_upgrade_scanner_desc },
		{ kind: 'light', name: m.grove_upgrade_light, desc: m.grove_upgrade_light_desc }
	];

	const upgradeName = (kind: UpgradeKind) =>
		UPGRADES.find((upgrade) => upgrade.kind === kind)!.name();

	/** Short lines of what a level gives, for the shop cards */
	function gearStats(gear: UpgradeKind, level: number): string[] {
		switch (gear) {
			case 'lens':
				return [m.grove_stat_marker({ percent: Math.round(level * LENS_SLOW * 100) })];
			case 'screwdriver':
				return [
					m.grove_stat_zone({ percent: Math.round(level * SCREWDRIVER_WIDE * 100) }),
					m.grove_stat_luck({ percent: Math.round(level * SCREWDRIVER_LUCK * 100) })
				];
			case 'backpack':
				return [m.grove_stat_slots({ slots: CARRY_BASE + level * BACKPACK_SLOTS })];
			case 'scanner':
				return [m.grove_stat_growth({ percent: level * 8 }), m.grove_stat_field({ count: level })];
			case 'light':
				return [
					m.grove_light_radius({
						radius: LIGHT_RADII[Math.min(LIGHT_RADII.length - 1, level)]
					})
				];
		}
	}

	/** The levels a shop lists, from the first one up */
	const SHOP_LEVELS = Array.from({ length: UPGRADE_MAX }, (_, index) => index + 1);

	/** What stands between the player and a gated level, in one short line */
	function gateText(gate: UpgradeGate): string {
		const quest = gate.quest ? questTitle(gate.quest) : null;
		if (quest && gate.playerLevel !== undefined)
			return m.grove_upgrade_quest_or_level({ level: gate.playerLevel, quest });
		if (quest)
			return m.grove_upgrade_locked({ quest, name: npcName(questById(gate.quest!).giver) });
		return m.grove_upgrade_level({ level: gate.playerLevel ?? 1 });
	}

	const FIND_NAME: Record<HiddenId, () => string> = {
		drawing: m.grove_find_drawing,
		card: m.grove_find_card,
		letter: m.grove_find_letter,
		poem: m.grove_find_poem
	};

	const SITE_LABEL = {
		'shop-lens': m.grove_site_shop_lens,
		'shop-screwdriver': m.grove_site_shop_screwdriver,
		'shop-backpack': m.grove_site_shop_backpack,
		'shop-scanner': m.grove_site_shop_scanner,
		'shop-light': m.grove_site_shop_light,
		scraper: m.grove_site_scraper,
		datacenter: m.grove_site_datacenter
	};
	const siteLabel = (kind: SiteKind) => SITE_LABEL[kind]();
	/** What a buyer pays for a carried find */
	const SELL_RATE = 1;
	const DATACENTER_RATE = 1.5;
	/** The datacenter only takes cards worth its racks */
	const datacenterTakes = (record: { card: string }) =>
		rarityIndex(cardById(record.card).rarity) >= 2;
	const save = $derived(game.save);
	const activeBoosters = $derived(
		BOOSTERS.filter((booster) => (save.boosters[booster.id] ?? 0) > 0)
	);
	const power = $derived(homeServerPower(save));
	/** The gear of the shop panel that is open, if it is a shop */
	const shopGear = $derived(
		panel &&
			panel !== 'friends' &&
			panel !== 'portal' &&
			panel !== 'npc' &&
			panel !== 'quests' &&
			panel !== 'backpack' &&
			panel !== 'server'
			? gearOf(panel)
			: null
	);
	const cap = $derived(carryCap(save.upgrades));
	const distinct = $derived(Object.keys(save.collection).length);
	const harvest = $derived(game.harvest);
	const harvestCard = $derived(harvest ? cardById(harvest.card) : null);
	const foundCard = $derived(game.found ? cardById(game.found.card) : null);
	const nearCard = $derived(game.near ? cardById(game.near.card) : null);
	const buffLeft = $derived(Math.ceil(game.buffMs / 1000));
	const interactTarget = $derived(
		pickInteractTarget({
			near: game.near !== null,
			backpackFull: save.carry.length >= cap,
			site: game.site,
			npc: game.npc,
			portal: game.portal,
			hidden: game.hidden
		})
	);
	/** What the big HUD button would do right now, for its little caption */
	const interactHint = $derived.by(() => {
		if (harvest || game.found) return m.grove_interact();
		const target = interactTarget;
		if (!target) {
			return game.near ? m.grove_backpack_full() : m.grove_nothing_in_reach();
		}
		if (target.kind === 'harvest') return nearCard?.name ?? m.grove_interact();
		if (target.kind === 'site') return siteLabel(target.site.kind);
		if (target.kind === 'npc') return npcName(target.npc.npc.id);
		if (target.kind === 'portal') return m.grove_portal_use();
		return FIND_NAME[target.hidden.id]();
	});
	const canInteract = $derived(!harvest && !game.found && interactTarget !== null);
	const WeatherIcon = $derived(WEATHER_ICON[game.weather]);
	const PhaseIcon = $derived(PHASE_ICON[game.phase]);

	const art: GroveArt = {
		get jacket() {
			return jacket;
		},
		regionName,
		siteName: siteLabel,
		get look() {
			return { shirt: look.shirtColor, skin: look.skin, hair: look.hairColor };
		},
		get friends() {
			return game.mates.length ? [...game.markers, ...game.mates] : game.markers;
		},
		get lightRadius() {
			return lightRadius(save.upgrades);
		},
		portalOpen: (region) => save.visited.includes(region),
		npcImage: (id) => {
			const image = portraits.get(id);
			return image?.complete && image.naturalWidth > 0 ? image : null;
		},
		npcName,
		npcMark: (id) => npcMark(save, id),
		get found() {
			return save.finds;
		},
		caveExit: () => m.grove_cave_exit()
	};

	async function joinRoom(code: string) {
		joining = true;
		joinFailed = false;
		const ok = await game.joinRoom(code, {
			shirt: look.shirtColor,
			skin: look.skin,
			hair: look.hairColor
		});
		joining = false;
		joinFailed = !ok;
		if (ok) panel = null;
	}

	// A new outfit goes out to the room with the next position
	$effect(() => {
		game.setLook({ shirt: look.shirtColor, skin: look.skin, hair: look.hairColor });
	});

	/** The region a friend is walking in, for the list */
	function friendWhere(x: number, y: number): string {
		const region = regionAt(x, y);
		return region ? regionName(region) : m.grove_world_wild();
	}

	/** Sends the room as a link that opens the grove and joins it */
	function inviteFriends(room: string) {
		void openTelegramLink(
			telegramShareUrl(
				telegramAppLink(groveStartParam(room)),
				m.grove_world_invite_text({ code: room })
			)
		);
	}

	function openPanel(next: NonNullable<typeof panel>) {
		lastSale = null;
		panel = next;
	}

	/** Moves focus into an overlay when it opens, so keyboard players land inside it */
	function focusOnMount(node: HTMLElement) {
		node.focus();
	}

	function createRoom() {
		const code = Array.from(
			{ length: 6 },
			() => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]
		).join('');
		roomCode = code;
		void joinRoom(code);
	}

	// --- Canvas ---------------------------------------------------------------------------------

	function resize() {
		if (!canvas || !context) return;
		const rect = canvas.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return;
		// Capped at 2: sharper is not visible on a phone, but costs fill rate every frame
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const width = Math.round(rect.width * ratio);
		const height = Math.round(rect.height * ratio);
		// Setting the size wipes the canvas, so only do it when the size really changed
		if (canvas.width === width && canvas.height === height) return;
		canvas.width = width;
		canvas.height = height;
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		view = { width: rect.width, height: rect.height };
		// Repaint before the browser shows the wiped canvas, or it flashes blank for a frame
		draw();
	}

	function draw() {
		if (!context || view.width === 0) return;
		drawGrove(context, game.world, view, art);
	}

	let last = 0;
	let visible = true;
	const loop = createRestingLoop(
		(now) => {
			const dt = last ? now - last : 0;
			last = now;
			game.step(dt);
			draw();
		},
		() => visible && document.visibilityState !== 'hidden'
	);

	function wake() {
		if (loop.resting) last = 0;
		loop.wake();
	}

	onMount(() => {
		showTutorial = firstPlay('grove');
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_grove?: GroveGame }).__ww3_grove = game;
		}
		// Back into the world joined last time, when the app can reach the bot
		const saved = game.savedRoom();
		if (saved && account.inTelegram) void joinRoom(saved);
		// An invite link opened while the grove is already up
		const onInvite = (event: Event) => {
			const room = (event as CustomEvent<string>).detail;
			if (room !== game.room) void joinRoom(room);
		};
		window.addEventListener(GROVE_INVITE_EVENT, onInvite);
		// The squad shares this world: mates see the player, and can join, without anyone hosting
		game.coopOpen();
		context = canvas?.getContext('2d') ?? null;
		jacket = new Image();
		jacket.src = '/assets/cameos/leather-jacket.svg';
		for (const npc of NPCS) {
			const image = new Image();
			image.src = `/assets/cameos/${npc.portrait}`;
			portraits.set(npc.id, image);
		}
		const observer = new ResizeObserver(resize);
		if (canvas) observer.observe(canvas);
		const intersect = new IntersectionObserver(([entry]) => {
			visible = entry?.isIntersecting ?? true;
			if (visible) {
				draw();
				wake();
			} else {
				loop.stop();
			}
		});
		if (canvas) intersect.observe(canvas);
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') loop.stop();
			else if (visible) wake();
		};
		document.addEventListener('visibilitychange', onVisibility);
		resize();
		wake();
		return () => {
			loop.stop();
			clearTimeout(bannerTimer);
			clearTimeout(caveTimer);
			clearTimeout(takenTimer);
			observer.disconnect();
			intersect.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			window.removeEventListener(GROVE_INVITE_EVENT, onInvite);
			// Friends stop seeing the player at once; the room is joined again on the next visit
			game.disconnect();
			// Mates play on in the shared world; one of them keeps it now
			game.coopClose();
		};
	});

	// --- The floating stick -----------------------------------------------------------------------

	const STICK_RADIUS = 56;
	const DEAD_ZONE = 0.12;
	let stick = $state<{ id: number; baseX: number; baseY: number; dx: number; dy: number } | null>(
		null
	);
	/** Keys held down, read whenever the stick is not in use */
	let held = new Set<string>();

	function applyInput() {
		if (stick) {
			const share = Math.min(1, Math.hypot(stick.dx, stick.dy) / STICK_RADIUS);
			if (share < DEAD_ZONE) game.move(0, 0);
			else game.move(stick.dx / STICK_RADIUS, stick.dy / STICK_RADIUS);
			return;
		}
		const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
		const y = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
		game.move(x, y);
	}

	function localPoint(event: PointerEvent) {
		const rect = canvas!.getBoundingClientRect();
		return { x: event.clientX - rect.left, y: event.clientY - rect.top };
	}

	function onStickDown(event: PointerEvent) {
		if (stick || !canvas) return;
		event.preventDefault();
		canvas.setPointerCapture?.(event.pointerId);
		const point = localPoint(event);
		stick = { id: event.pointerId, baseX: point.x, baseY: point.y, dx: 0, dy: 0 };
	}

	function onStickMove(event: PointerEvent) {
		if (!stick || event.pointerId !== stick.id) return;
		const point = localPoint(event);
		let dx = point.x - stick.baseX;
		let dy = point.y - stick.baseY;
		const length = Math.hypot(dx, dy);
		if (length > STICK_RADIUS) {
			// The base follows the finger, so a long drag never leaves the stick stuck at its edge
			stick.baseX += (dx / length) * (length - STICK_RADIUS);
			stick.baseY += (dy / length) * (length - STICK_RADIUS);
			dx = (dx / length) * STICK_RADIUS;
			dy = (dy / length) * STICK_RADIUS;
		}
		stick.dx = dx;
		stick.dy = dy;
		applyInput();
	}

	function onStickUp(event: PointerEvent) {
		if (!stick || event.pointerId !== stick.id) return;
		stick = null;
		applyInput();
	}

	// --- The keyboard ----------------------------------------------------------------------------

	const directionOf = (key: string): 'left' | 'right' | 'up' | 'down' | null => {
		if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
		if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
		if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'up';
		if (key === 'ArrowDown' || key === 's' || key === 'S') return 'down';
		return null;
	};

	function onKeyDown(event: KeyboardEvent) {
		if (event.key === 'e' || event.key === 'E') {
			if (!showIndex && !panel && !squadOpen) useNearby();
			return;
		}
		if (event.key === 'Escape') {
			showIndex = false;
			panel = null;
			return;
		}
		const direction = directionOf(event.key);
		if (!direction) return;
		const target = event.target;
		if (target instanceof HTMLElement && target.closest('button, a, input, textarea')) return;
		event.preventDefault();
		held.add(direction);
		applyInput();
	}

	function onKeyUp(event: KeyboardEvent) {
		const direction = directionOf(event.key);
		if (!direction) return;
		held.delete(direction);
		applyInput();
	}
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} />

<!-- A quest: what it asks, who gave it, how far along it is and what it pays -->
{#snippet questCard(quest: Quest, withGiver = false)}
	{@const done = questProgress(save, quest)}
	{@const target = questTarget(quest)}
	{@const ready = isReady(save, quest)}
	{@const unlocks = questUnlocks(quest.id)}
	<div
		class="flex flex-col gap-1 rounded-lg border-2 border-ink p-2.5 {ready
			? 'bg-khaki/30'
			: 'bg-paper'}"
	>
		<p class="font-display leading-tight font-bold">{questTitle(quest.id)}</p>
		<p class="text-xs leading-snug opacity-80">{QUEST_TEXT[quest.id].ask()}</p>
		{#if withGiver}
			<p class="text-xs font-bold opacity-60">
				{ready
					? m.grove_quest_ready({ name: npcName(quest.giver) })
					: m.grove_quest_from({
							name: npcName(quest.giver),
							town: regionName(npcById(quest.giver).region)
						})}
			</p>
		{/if}
		{#if isActive(save, quest.id)}
			<div class="flex items-center gap-2">
				<div class="h-2 flex-1 overflow-hidden rounded-full border border-ink bg-sand">
					<div class="h-full bg-khaki" style:width="{(done / target) * 100}%"></div>
				</div>
				<span class="text-xs font-bold tabular-nums">{done} / {target}</span>
			</div>
		{/if}
		<p class="text-xs font-bold">
			{m.grove_quest_reward({ coins: quest.coins })}{#if unlocks}
				· {m.grove_quest_unlocks({ gear: unlocks })}{/if}
		</p>
	</div>
{/snippet}

<GameShell
	title={m.mode_grove_name()}
	score={save.coins}
	best={save.bestSale || null}
	immersive
	landscape
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm"
			aria-label={m.grove_index()}
			onclick={() => (showIndex = true)}
		>
			{m.grove_index()}
		</button>
		<button
			type="button"
			class="btn-chunky relative min-h-8 px-2 py-1 text-sm"
			aria-label={m.grove_quests()}
			onclick={() => openPanel('quests')}
		>
			<IconScroll class="size-4" aria-hidden="true" />
			{#if readyCount}
				<span
					class="absolute -top-1.5 -end-1.5 grid size-4 place-items-center rounded-full border-2 border-ink bg-khaki text-[10px] leading-none font-bold tabular-nums"
					>{readyCount}</span
				>
			{/if}
		</button>
		<button
			type="button"
			class="btn-chunky relative min-h-8 px-2 py-1 text-sm"
			aria-label={m.grove_server_title()}
			onclick={() => openPanel('server')}
		>
			<IconServer class="size-4" aria-hidden="true" />
			{#if activeBoosters.length}
				<span
					class="absolute -top-1.5 -end-1.5 grid size-4 place-items-center rounded-full border-2 border-ink bg-flag-blue text-[10px] leading-none font-bold text-paper tabular-nums"
					>{activeBoosters.length}</span
				>
			{/if}
		</button>
		<button
			type="button"
			class="btn-chunky relative min-h-8 px-2 py-1 text-sm"
			aria-label={m.squad_title()}
			title={m.squad_title()}
			onclick={() => (squadOpen = true)}
		>
			<IconUsersRound class="size-4" aria-hidden="true" />
			{#if game.coop.shared}
				<span
					class="absolute -top-1.5 -end-1.5 grid size-4 place-items-center rounded-full border-2 border-ink bg-[#22c3b0] text-[10px] leading-none font-bold tabular-nums"
					>{game.coop.peers.length}</span
				>
			{/if}
		</button>
		<button
			type="button"
			class="btn-chunky min-h-8 px-2 py-1 text-sm"
			aria-label={m.grove_friends()}
			onclick={() => openPanel('friends')}
		>
			<IconUsers class="size-4" aria-hidden="true" />
			{#if game.friends.length}
				<span class="tabular-nums">{game.friends.length}</span>
			{/if}
		</button>
	{/snippet}

	<section class="relative flex min-h-0 flex-1 flex-col">
		<!-- The sky right now: weather, day or night, and the jacket when it drifts in -->
		<div
			class="pointer-events-none absolute inset-x-2 top-[max(0.5rem,var(--hud-top))] z-10 flex flex-col gap-1"
		>
			<div class="flex flex-wrap items-center gap-1.5 font-display text-xs font-bold">
				<span
					class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-paper px-2 py-0.5"
				>
					<WeatherIcon class="size-3.5" aria-hidden="true" />
					{weatherLabel(game.weather)}
				</span>
				<span
					class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sand px-2 py-0.5"
				>
					<PhaseIcon class="size-3.5" aria-hidden="true" />
					{phaseLabel(game.phase)}
				</span>
				<span
					class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 tabular-nums"
				>
					<IconStar class="size-3.5" aria-hidden="true" />
					{m.grove_gate_level_short({ level: playerLevel })}
				</span>
				{#if save.streak > 0}
					<span
						class="streak-chip inline-flex items-center gap-1 rounded-full border-2 border-ink bg-[#ffb057] px-2 py-0.5 tabular-nums"
						title={m.grove_streak_hint()}
					>
						<IconZap class="size-3.5" aria-hidden="true" />
						{m.grove_streak({ count: save.streak })}
					</span>
				{/if}
				{#if game.layer === 'underground'}
					<span
						class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-[#4a4352] px-2 py-0.5 text-paper"
					>
						<IconMountain class="size-3.5" aria-hidden="true" />
						{m.grove_cave_underground()}
					</span>
				{/if}
				{#if game.buffMs > 0}
					<span
						class="jacket-chip inline-flex items-center gap-1 rounded-full border-2 border-ink bg-[#7dd3fc] px-2 py-0.5"
					>
						<IconShirt class="size-3.5" aria-hidden="true" />
						{m.grove_jacket_buff({ seconds: buffLeft })}
					</span>
				{:else if game.jacketHere}
					<span
						class="jacket-chip inline-flex items-center gap-1 rounded-full border-2 border-ink bg-[#7dd3fc] px-2 py-0.5"
					>
						<IconShirt class="size-3.5" aria-hidden="true" />
						{m.grove_jacket_here()}
					</span>
				{/if}
				{#if game.coop.shared}
					<span
						class="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border-2 border-ink bg-[#22c3b0] px-2 py-0.5"
					>
						<IconUsersRound class="size-3.5 shrink-0" aria-hidden="true" />
						<span class="truncate" dir="auto">{m.coop_with({ names: mateNames })}</span>
					</span>
				{/if}
				{#each activeBoosters as booster (booster.id)}
					{@const BoosterIcon = BOOSTER_TEXT[booster.id].icon}
					<span
						class="booster-chip inline-flex items-center gap-1 rounded-full border-2 border-ink px-2 py-0.5 text-paper"
						style:background={booster.color}
					>
						<BoosterIcon class="size-3.5" aria-hidden="true" />
						{BOOSTER_TEXT[booster.id].name()} · {boosterSeconds(booster.id)}s
					</span>
				{/each}
			</div>
			<p class="truncate text-[0.7rem] leading-snug font-bold opacity-60">
				{game.phase === 'night' ? m.grove_weather_night_effect() : weatherEffect(game.weather)}
			</p>
			<!-- A squad mate's grove is running: one tap and this player walks in it too -->
			<CoopJoinButton
				session={game.coop}
				onjoin={(offer) => game.joinMatch(offer)}
				class="pointer-events-auto max-w-xs"
			/>
		</div>

		<div
			class="absolute inset-0 touch-none overflow-hidden"
			role="application"
			aria-label={m.mode_grove_name()}
			data-playfield
			onpointerdown={onStickDown}
			onpointermove={onStickMove}
			onpointerup={onStickUp}
			onpointercancel={onStickUp}
		>
			<canvas bind:this={canvas} class="absolute inset-0 block size-full"></canvas>
			{#if regionBanner}
				<span
					class="region-banner pointer-events-none absolute inset-x-0 top-[calc(var(--hud-top)+4.5rem)] z-10 mx-auto w-fit rounded-lg border-3 border-ink bg-paper/90 px-4 py-1 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]"
				>
					{regionBanner.name}
					{#if regionBanner.opened}
						<span class="block text-center text-xs text-flag-blue">{m.grove_portal_opened()}</span>
					{/if}
				</span>
			{/if}
			{#if caveBanner}
				<span
					class="region-banner pointer-events-none absolute inset-x-0 top-[calc(var(--hud-top)+8.5rem)] z-10 mx-auto flex w-fit max-w-[92%] items-center gap-1 rounded-lg border-3 border-ink bg-paper/90 px-3 py-1 text-center font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
					role="status"
				>
					<IconMountain class="size-4 shrink-0" aria-hidden="true" />
					{caveBanner === 'entered' ? m.grove_cave_entered() : m.grove_cave_left()}
				</span>
			{/if}
			{#if takenBanner}
				<span
					class="region-banner pointer-events-none absolute inset-x-0 top-[calc(var(--hud-top)+11.5rem)] z-10 mx-auto flex w-fit max-w-[92%] items-center gap-1 rounded-lg border-3 border-ink bg-paper/90 px-3 py-1 text-center font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
					role="status"
				>
					<IconUsersRound class="size-4 shrink-0" aria-hidden="true" />
					{m.grove_coop_taken()}
				</span>
			{/if}
			{#if game.blocked}
				<span
					class="pointer-events-none absolute inset-x-0 top-[calc(var(--hud-top)+8rem)] z-10 mx-auto flex w-fit items-center gap-1 rounded-lg border-3 border-ink bg-paper/90 px-3 py-1 font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
					role="status"
				>
					<IconLock class="size-4 shrink-0" aria-hidden="true" />
					{gateLine(game.blocked)}
				</span>
			{/if}
			{#if stick}
				<span
					class="pointer-events-none absolute rounded-full border-2 border-ink/50 bg-paper/40"
					style:left="{stick.baseX}px"
					style:top="{stick.baseY}px"
					style:width="{STICK_RADIUS * 2}px"
					style:height="{STICK_RADIUS * 2}px"
					style:translate="-50% -50%"
					aria-hidden="true"
				></span>
				<span
					class="pointer-events-none absolute rounded-full border-2 border-ink bg-explosion-yellow/80"
					style:left="{stick.baseX + stick.dx}px"
					style:top="{stick.baseY + stick.dy}px"
					style:width="44px"
					style:height="44px"
					style:translate="-50% -50%"
					aria-hidden="true"
				></span>
			{/if}
		</div>

		<!-- The touch HUD, laid out like the raid's: the big action under the right thumb -->
		<div
			class="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
		>
			<div class="pointer-events-auto flex items-end gap-2">
				<button
					type="button"
					class="flex size-14 touch-none items-center justify-center rounded-full border-3 border-ink bg-paper shadow-[3px_3px_0_var(--color-ink)] active:translate-y-0.5"
					aria-label={m.grove_collection({ found: distinct, total: CARDS.length })}
					onclick={() => (showIndex = true)}
				>
					<IconCpu class="size-7" aria-hidden="true" />
				</button>
				<button
					type="button"
					class="relative flex size-14 touch-none items-center justify-center rounded-full border-3 border-ink bg-paper shadow-[3px_3px_0_var(--color-ink)] active:translate-y-0.5"
					aria-label={m.grove_backpack({ carried: save.carry.length, cap })}
					onclick={() => openPanel('backpack')}
				>
					<IconPackage class="size-7" aria-hidden="true" />
					<span
						class="absolute -top-1.5 -end-1.5 rounded-full border-2 border-ink bg-khaki px-1 text-[10px] leading-4 font-bold tabular-nums"
					>
						{save.carry.length}/{cap}
					</span>
				</button>
			</div>
			<button
				type="button"
				class="pointer-events-auto flex size-24 touch-none flex-col items-center justify-center gap-0.5 rounded-full border-4 border-ink bg-explosion-yellow text-center shadow-[4px_4px_0_var(--color-ink)] active:translate-y-0.5 disabled:bg-sand disabled:opacity-70"
				disabled={!canInteract}
				onclick={useNearby}
			>
				<IconHand class="size-8" aria-hidden="true" />
				<span class="font-display text-xs leading-none font-black uppercase">
					{m.grove_interact()}
				</span>
				<span class="line-clamp-2 px-1 text-[0.6rem] leading-tight font-bold opacity-80">
					{interactHint}
				</span>
			</button>
		</div>
	</section>

	<!-- The first visit walks through the controls once -->
	<TutorialModal
		open={showTutorial}
		title={m.grove_tutorial_title()}
		closeLabel={m.grove_close()}
		onclose={() => (showTutorial = false)}
	>
		<GroveSiliconScene class="w-full" />
		<p class="font-bold">{m.grove_controls_hint()}</p>
		<p>{m.grove_tutorial_night()}</p>
		<p>{m.grove_tutorial_gear()}</p>
	</TutorialModal>

	<!-- Only ever played sideways: upright on a phone, a card asks to turn it -->
	<RotateHint />

	<!-- Forming a squad from the grove: mates then share this world -->
	<SquadSheet open={squadOpen} onclose={closeSquad} />

	<!-- The cutting minigame -->
	{#if harvest && harvestCard}
		{@const spec = RARITY_SPECS[harvestCard.rarity]}
		<div
			class="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
			role="dialog"
			aria-modal="true"
			aria-label={harvestCard.name}
		>
			<div
				class="sticker pop-in flex w-full max-w-sm flex-col items-center gap-3 p-5 text-center"
				style:--tilt="-0.8deg"
			>
				<GroveHardwareCard card={harvestCard} mutation={harvest.mutation} size={150} />
				<h3 class="font-display text-lg leading-tight font-bold">{harvestCard.name}</h3>
				<div class="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
					<span
						class="rounded-full border-2 border-ink bg-paper px-2 py-0.5"
						style:color={spec.color}
					>
						{RARITY_LABEL[harvestCard.rarity]()}
					</span>
					{#if harvest.mutation}
						<span
							class="rounded-full border-2 border-ink bg-paper px-2 py-0.5"
							style:color={mutationById(harvest.mutation).color}
						>
							{MUTATION_LABEL[harvest.mutation]()}
						</span>
					{/if}
					<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums">
						{m.grove_vram({ gb: harvest.vramGb })}
					</span>
				</div>
				<p class="text-sm leading-snug opacity-80">{m.grove_harvest_hint()}</p>

				<div class="flex items-center gap-1.5" aria-hidden="true">
					{#each Array.from({ length: harvest.cuts }, (_, i) => i) as i (i)}
						<span
							class="size-3 rounded-full border-2 border-ink {i < harvest.round
								? 'bg-khaki'
								: 'bg-paper'}"
						></span>
					{/each}
				</div>
				<p class="text-xs font-bold tabular-nums opacity-70">
					{m.grove_harvest_round({
						round: Math.min(harvest.round + 1, harvest.cuts),
						cuts: harvest.cuts
					})}
				</p>

				<button
					type="button"
					class="relative block h-10 w-full overflow-hidden rounded-full border-3 border-ink bg-sand"
					dir="ltr"
					aria-label={m.grove_harvest_cut()}
					onclick={() => game.cutNow()}
				>
					<span
						class="absolute inset-y-0 bg-explosion-yellow/80"
						style:left="{harvest.zone.start * 100}%"
						style:width="{(harvest.zone.end - harvest.zone.start) * 100}%"
					></span>
					<span
						class="needle absolute inset-y-0 w-1 -translate-x-1/2 bg-tie-red"
						style:left="{harvest.needle * 100}%"
					></span>
				</button>

				<button
					type="button"
					class="btn-chunky w-full bg-explosion-yellow py-2 font-display text-lg font-bold"
					use:focusOnMount
					onclick={() => game.cutNow()}
				>
					{m.grove_harvest_cut()}
				</button>
			</div>
		</div>
	{/if}

	<!-- What the harvest brought -->
	{#if game.found && foundCard}
		<div
			class="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
			role="dialog"
			aria-modal="true"
			aria-label={foundCard.name}
		>
			<div
				class="sticker pop-in flex w-full max-w-sm flex-col items-center gap-2 p-5 text-center"
				style:--tilt="0.8deg"
			>
				{#if game.foundIsNew}
					<span
						class="rounded-full border-2 border-ink bg-explosion-yellow px-3 py-0.5 font-display text-sm font-black uppercase"
					>
						{m.grove_new_card()}
					</span>
				{/if}
				<GroveHardwareCard card={foundCard} mutation={game.found.mutation} size={150} />
				<h3 class="font-display text-lg leading-tight font-bold">{foundCard.name}</h3>
				<p class="text-sm font-bold">
					{m.grove_found_line({ grade: GRADE_LABEL[game.found.grade](), coins: game.found.coins })}
				</p>
				{#if game.found.grade === 'rough' && save.streak > 0}
					<p class="text-xs font-bold text-tie-red">{m.grove_streak_lost()}</p>
				{:else if save.streak > 0}
					<p class="text-xs font-bold">
						{m.grove_streak_bonus({
							percent: Math.round((streakMultiplier(save.streak) - 1) * 100)
						})}
					</p>
				{/if}
				{#if game.pendingRegionReward > 0}
					<p class="text-xs font-bold text-flag-blue">
						{m.grove_region_complete_reward({
							region: regionName(cardById(game.found.card).region),
							coins: game.pendingRegionReward
						})}
					</p>
				{/if}
				{#if game.found.mutation}
					<p class="text-xs font-bold" style:color={mutationById(game.found.mutation).color}>
						{MUTATION_LABEL[game.found.mutation]()}
					</p>
				{/if}
				{#if game.found.vramGb}
					<p class="text-xs font-bold tabular-nums opacity-70">
						{m.grove_vram({ gb: game.found.vramGb })}
					</p>
				{/if}
				<button
					type="button"
					class="btn-chunky w-full bg-explosion-yellow py-2 font-display text-lg font-bold"
					use:focusOnMount
					onclick={() => game.collectFound()}
				>
					{m.grove_collect()}
				</button>
			</div>
		</div>
	{/if}

	<!-- The index of every card -->
	{#if showIndex}
		<div
			class="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-3 sm:items-center"
			role="dialog"
			aria-modal="true"
			aria-labelledby="grove-index-title"
		>
			<div
				class="sticker pop-in flex max-h-[90dvh] w-full max-w-xl flex-col gap-3 overflow-y-auto p-4"
				style:--tilt="0.4deg"
			>
				<div class="flex items-center justify-between gap-2">
					<h2 id="grove-index-title" class="font-display text-xl font-bold">
						{m.grove_index_title()}
					</h2>
					<button
						type="button"
						class="btn-chunky px-2 py-1 text-sm"
						aria-label={m.grove_close()}
						use:focusOnMount
						onclick={() => (showIndex = false)}
					>
						<IconX class="size-4" aria-hidden="true" />
					</button>
				</div>
				<p class="text-sm font-bold tabular-nums">
					{m.grove_collection({ found: distinct, total: CARDS.length })}
				</p>
				<div class="flex flex-wrap gap-1.5 font-display text-xs font-bold">
					<span class="rounded-full border-2 border-ink bg-khaki px-2 py-0.5 tabular-nums">
						{m.grove_stats_harvested({ count: save.harvested })}
					</span>
					<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums">
						{m.grove_stats_mutations({ count: save.mutations.length })}
					</span>
					<span
						class="rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 tabular-nums"
					>
						{m.grove_stats_best_vram({ gb: save.bestVram })}
					</span>
					<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums">
						{m.grove_stats_best_sale({ coins: save.bestSale })}
					</span>
				</div>
				{#each REGIONS as region (region.id)}
					{@const regionCards = cardsOf(region.id)}
					{@const found = regionCards.filter((card) => card.id in save.collection).length}
					{@const paid = save.rewardedRegions.includes(region.id)}
					<div class="flex flex-col gap-1.5">
						<h3 class="font-display text-sm font-bold uppercase opacity-70">
							{regionName(region.id)}
							<span class="tabular-nums">({found}/{regionCards.length})</span>
							{#if paid}
								<span class="text-flag-blue">✓</span>
							{:else}
								<span class="text-[0.65rem] font-bold normal-case opacity-80">
									{m.grove_region_reward({ coins: regionReward(region.id) })}
								</span>
							{/if}
						</h3>
						<p class="-mt-1 text-xs leading-snug opacity-60">{regionDesc(region.id)}</p>
						<div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
							{#each regionCards as card (card.id)}
								{@const entry = save.collection[card.id]}
								<div
									class="flex items-center gap-2 rounded-lg border-2 border-ink/30 bg-paper/70 p-1.5"
								>
									<GroveHardwareCard {card} found={!!entry} size={56} />
									<span class="min-w-0">
										<span class="block truncate text-xs font-bold">{entry ? card.name : '???'}</span
										>
										<span
											class="block text-[0.65rem] font-bold"
											style:color={RARITY_SPECS[card.rarity].color}
										>
											{RARITY_LABEL[card.rarity]()}
										</span>
										{#if entry}
											<span class="block text-[0.65rem] tabular-nums opacity-70">
												×{entry.count} · {GRADE_LABEL[entry.best]()}
											</span>
										{/if}
									</span>
								</div>
							{/each}
						</div>
					</div>
				{/each}
				<GroveSiliconScene class="w-full" />
			</div>
		</div>
	{/if}

	<!-- The panel of whichever place the player is standing at -->
	{#if panel}
		<div
			class="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-3 sm:items-center"
			role="dialog"
			aria-modal="true"
			aria-labelledby="grove-panel-title"
		>
			<div
				class="sticker pop-in flex max-h-[90dvh] w-full max-w-md flex-col gap-3 overflow-y-auto p-4"
				style:--tilt="-0.4deg"
			>
				<div class="flex items-center justify-between gap-2">
					<h2 id="grove-panel-title" class="font-display text-xl font-bold">
						{panel === 'friends'
							? m.grove_world_title()
							: panel === 'portal'
								? m.grove_portal_title()
								: panel === 'quests'
									? m.grove_quests()
									: panel === 'backpack'
										? m.grove_backpack_title()
										: panel === 'server'
											? m.grove_server_title()
											: panel === 'npc'
												? talkingTo
													? npcName(talkingTo)
													: ''
												: siteLabel(panel)}
					</h2>
					<button
						type="button"
						class="btn-chunky px-2 py-1 text-sm"
						aria-label={m.grove_close()}
						use:focusOnMount
						onclick={() => (panel = null)}
					>
						<IconX class="size-4" aria-hidden="true" />
					</button>
				</div>

				{#if shopGear}
					{@const gear = shopGear}
					<p class="text-sm font-bold tabular-nums">{m.grove_bank({ coins: save.coins })}</p>
					<div class="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2">
						{#each SHOP_LEVELS as level (level)}
							{@const owned = save.upgrades[gear] >= level}
							{@const next = level === save.upgrades[gear] + 1}
							{@const cost = upgradeCost(gear, level - 1)}
							{@const lock = next ? upgradeLock(save, gear, playerLevel) : null}
							{@const canBuy = next && cost !== null && save.coins >= cost && !lock}
							<article
								class="flex w-44 shrink-0 snap-start flex-col items-center gap-2 rounded-lg border-2 border-ink p-3 text-center {owned
									? 'bg-khaki/40'
									: 'bg-paper'}"
							>
								<p class="font-display text-sm leading-tight font-bold">{upgradeName(gear)}</p>
								<p class="text-xs font-bold tabular-nums">{m.grove_level_badge({ level })}</p>
								<div class="flex flex-col gap-0.5 text-xs leading-snug opacity-70">
									{#each gearStats(gear, level) as line (line)}
										<span>{line}</span>
									{/each}
								</div>
								<div class="mt-auto flex w-full flex-col gap-1">
									{#if owned}
										<span class="text-xs font-bold">{m.grove_shop_owned()}</span>
									{:else}
										<button
											type="button"
											class="btn-chunky w-full bg-explosion-yellow px-2 py-1 text-xs"
											disabled={!canBuy}
											onclick={() => game.buy(gear, playerLevel)}
										>
											{cost === null ? m.grove_upgrade_max() : m.grove_upgrade_buy({ cost })}
										</button>
										{#if lock}
											<p
												class="flex items-start justify-center gap-1 text-[0.65rem] leading-tight font-bold text-tie-red"
											>
												<IconLock class="mt-px size-3 shrink-0" aria-hidden="true" />
												{gateText(lock)}
											</p>
										{:else if !next && cost !== null}
											<p class="text-[0.65rem] leading-tight opacity-60">
												{m.grove_shop_first({ level: save.upgrades[gear] + 1 })}
											</p>
										{:else if cost !== null && save.coins < cost}
											<p class="text-[0.65rem] leading-tight font-bold text-tie-red">
												{m.grove_shop_need_coins()}
											</p>
										{/if}
									{/if}
								</div>
							</article>
						{/each}
					</div>
					<GroveCabinScene class="w-full" />
				{:else if panel === 'portal'}
					<p class="text-sm leading-snug opacity-80">{m.grove_portal_body()}</p>
					<div class="flex items-center justify-between gap-2">
						<h3 class="font-display text-sm font-bold uppercase opacity-70">
							{m.grove_gate_title()}
						</h3>
						<span
							class="rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-xs font-bold tabular-nums"
						>
							{m.grove_gate_level({ level: playerLevel })}
						</span>
					</div>
					<div class="flex flex-col gap-1.5">
						{#each GROVE_WORLDS as world (world.id)}
							{@const open = isWorldOpen(world, playerLevel)}
							{@const level = worldProgress(world, playerLevel)}
							<article
								class="flex items-center gap-2 rounded-lg border-2 border-ink p-2"
								class:bg-khaki={open}
								class:bg-paper={!open}
							>
								<span
									class="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink"
									class:bg-explosion-yellow={open}
									class:bg-sand={!open}
									class:opacity-60={!open}
									aria-hidden="true"
								>
									{#if open}
										<IconLockOpen class="size-4" />
									{:else}
										<IconLock class="size-4" />
									{/if}
								</span>
								<div class="min-w-0 flex-1">
									<p class="font-display text-sm leading-tight font-bold">
										{worldName(world.id)}
									</p>
									<p class="truncate text-[0.65rem] leading-snug font-bold opacity-60">
										{world.regions.map((region) => regionName(region)).join(' · ')}
									</p>
									{#if !open}
										<div class="mt-1 h-1.5 overflow-hidden rounded-full border border-ink bg-sand">
											<div
												class="h-full bg-khaki"
												style:width="{(level / world.requiredLevel) * 100}%"
											></div>
										</div>
									{/if}
								</div>
								<span class="shrink-0 text-end text-[0.7rem] leading-tight font-bold">
									{#if open}
										<span class="text-flag-blue">{m.grove_gate_open()}</span>
									{:else}
										<span class="block text-tie-red">
											{m.grove_gate_required({ level: world.requiredLevel })}
										</span>
										<span class="block tabular-nums opacity-70">
											{m.grove_gate_progress({ level, required: world.requiredLevel })}
										</span>
									{/if}
								</span>
							</article>
						{/each}
					</div>
					<div
						class="relative w-full overflow-hidden rounded-lg border-2 border-ink bg-[#c9d29a]"
						style:aspect-ratio="{WORLD_WIDTH} / {WORLD_HEIGHT}"
					>
						<svg
							viewBox="0 0 {WORLD_WIDTH} {WORLD_HEIGHT}"
							class="absolute inset-0 size-full"
							aria-hidden="true"
						>
							{#each REGION_AREAS as area (area.id)}
								<circle
									cx={area.x}
									cy={area.y}
									r={area.radius}
									fill={regionById(area.id).tint}
									opacity={isRegionOpen(area.id, playerLevel) ? 0.85 : 0.3}
									stroke="rgba(17,17,17,0.35)"
									stroke-width="26"
									stroke-dasharray="60 44"
								/>
							{/each}
							{#each TERRAIN as feature (feature)}
								<circle
									cx={feature.x}
									cy={feature.y}
									r={feature.radius}
									fill={feature.kind === 'lake'
										? '#6ab0d8'
										: feature.kind === 'forest'
											? 'rgba(90,138,58,0.55)'
											: '#8a8a90'}
									stroke={feature.kind === 'lake' ? '#111111' : undefined}
									stroke-width="14"
								/>
							{/each}
						</svg>
						{#each PORTALS as portal (portal.region)}
							{@const open = save.visited.includes(portal.region)}
							{@const unlocked = isRegionOpen(portal.region, playerLevel)}
							{@const here = game.portal?.region === portal.region}
							{@const required = worldOfRegion(portal.region).requiredLevel}
							<button
								type="button"
								class="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5"
								style:left="{(portal.x / WORLD_WIDTH) * 100}%"
								style:top="{(portal.y / WORLD_HEIGHT) * 100}%"
								disabled={!open || here || !unlocked}
								aria-label="{regionName(portal.region)}: {portalLabel(portal.region)}"
								onclick={() => travel(portal.region)}
							>
								<span class={portalBadge(portal.region)}>
									{#if here}
										<span class="size-2.5 rounded-full bg-paper"></span>
									{:else if !unlocked}
										<IconLock class="size-4" aria-hidden="true" />
									{:else if open}
										<IconMapPin class="size-4" aria-hidden="true" />
									{:else}
										<IconLock class="size-4" aria-hidden="true" />
									{/if}
								</span>
								<span
									class="rounded bg-paper/90 px-1 text-[0.55rem] leading-tight font-bold whitespace-nowrap"
								>
									{regionName(portal.region)}{#if !unlocked}
										· {m.grove_gate_level_short({ level: required })}{/if}
								</span>
							</button>
						{/each}
					</div>
					<p class="text-xs leading-snug opacity-60">{m.grove_portal_map_hint()}</p>
					<GroveSiliconScene class="w-full" />
				{:else if panel === 'npc' && talkingTo}
					{@const npc = npcById(talkingTo)}
					{@const quest = questOf(save, talkingTo)}
					<div class="flex items-start gap-3">
						<img
							src="/assets/cameos/{npc.portrait}"
							alt=""
							class="size-16 shrink-0 rounded-full border-3 border-ink bg-paper object-cover"
						/>
						<p
							class="relative rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm leading-snug"
						>
							{#if delivered}
								{m.grove_npc_delivered()}
							{:else if quest && isReady(save, quest)}
								{m.grove_npc_thanks()}
							{:else if quest}
								{NPC_HELLO[talkingTo]()}
							{:else if QUESTS.some((entry) => entry.giver === talkingTo && !save.quests[entry.id]?.done)}
								{m.grove_npc_later()}
							{:else}
								{m.grove_npc_done()}
							{/if}
						</p>
					</div>
					{#if quest}
						{@render questCard(quest)}
						{#if !isActive(save, quest.id)}
							<button
								type="button"
								class="btn-chunky bg-explosion-yellow px-4 py-2 font-display font-bold"
								onclick={() => game.accept(quest.id)}
							>
								{m.grove_quest_accept()}
							</button>
						{:else if isReady(save, quest)}
							<button
								type="button"
								class="btn-chunky harvest-pulse bg-khaki px-4 py-2 font-display font-bold"
								onclick={() => game.turnIn(quest.id)}
							>
								{m.grove_quest_turn_in({ coins: quest.coins })}
							</button>
						{/if}
					{/if}
				{:else if panel === 'quests'}
					{#if runningQuests.length === 0}
						<p
							class="rounded-lg border-2 border-dashed border-ink/40 p-3 text-center text-sm opacity-70"
						>
							{m.grove_quests_empty()}
						</p>
					{/if}
					{#each runningQuests as quest (quest.id)}
						{@render questCard(quest, true)}
					{/each}
				{:else if panel === 'friends'}
					{#if !account.inTelegram}
						<p class="text-sm leading-relaxed opacity-80">{m.grove_world_telegram()}</p>
					{:else if game.room}
						<p class="text-center font-display text-3xl font-bold tracking-[0.3em]">
							{game.room}
						</p>
						<p class="text-center text-sm opacity-70">
							{m.grove_world_joined({ code: game.room })}
						</p>
						<p class="text-center text-xs leading-snug opacity-60">{m.grove_world_sky()}</p>
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow px-4 py-1.5 text-sm"
							onclick={() => inviteFriends(game.room!)}
						>
							{m.grove_world_invite()}
						</button>
						<ul class="flex flex-col gap-1">
							{#each game.friends as friend (friend.id)}
								<li
									class="flex items-center gap-2 rounded-lg border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold"
								>
									<span
										class="size-4 shrink-0 rounded-full border-2 border-ink"
										style:background={friend.shirt}
										aria-hidden="true"
									></span>
									<span class="min-w-0 flex-1 truncate">{friend.name}</span>
									<span class="shrink-0 text-xs font-normal opacity-60">
										{friendWhere(friend.x, friend.y)}
									</span>
								</li>
							{/each}
							{#if game.friends.length === 0}
								<li
									class="rounded-lg border-2 border-dashed border-ink/40 p-3 text-center text-sm opacity-70"
								>
									{m.grove_world_empty()}
								</li>
							{/if}
						</ul>
						<button
							type="button"
							class="btn-chunky bg-tie-red px-4 py-1.5 text-sm text-paper"
							onclick={() => game.leaveRoom()}
						>
							{m.grove_world_leave()}
						</button>
					{:else}
						<p class="text-sm leading-relaxed opacity-80">{m.grove_world_body()}</p>
						<label class="flex flex-col gap-1 text-xs font-bold uppercase opacity-70">
							{m.grove_world_code()}
							<input
								class="rounded-lg border-2 border-ink bg-paper px-3 py-2 font-display text-lg font-bold tracking-widest uppercase opacity-100"
								bind:value={roomCode}
								maxlength="12"
								autocomplete="off"
								spellcheck="false"
							/>
						</label>
						<div class="flex flex-wrap gap-2">
							<button
								type="button"
								class="btn-chunky bg-explosion-yellow px-4 py-1.5 text-sm"
								disabled={joining || roomCode.trim().length < 4}
								onclick={() => joinRoom(roomCode)}
							>
								{m.grove_world_join()}
							</button>
							<button
								type="button"
								class="btn-chunky bg-khaki px-4 py-1.5 text-sm"
								disabled={joining}
								onclick={createRoom}
							>
								{m.grove_world_create()}
							</button>
						</div>
						{#if joinFailed}
							<p class="text-sm font-bold text-tie-red">{m.grove_world_failed()}</p>
						{/if}
					{/if}
				{:else if panel === 'backpack'}
					<p class="text-sm font-bold tabular-nums">
						{m.grove_backpack({ carried: save.carry.length, cap })}
					</p>
					<div class="h-2.5 overflow-hidden rounded-full border-2 border-ink bg-sand">
						<div class="h-full bg-khaki" style:width="{(save.carry.length / cap) * 100}%"></div>
					</div>
					{#if save.carry.length === 0}
						<p
							class="rounded-xl border-3 border-dashed border-ink/40 p-6 text-center text-sm opacity-70"
						>
							{m.grove_backpack_empty()}
						</p>
					{:else}
						{#each save.carry as record, index (index)}
							{@const type = cardById(record.card)}
							<div class="flex items-center gap-2 rounded-lg border-2 border-ink bg-paper p-2">
								<GroveHardwareCard card={type} mutation={record.mutation} size={62} />
								<div class="min-w-0 flex-1">
									<p class="truncate text-sm font-bold">{type.name}</p>
									<p class="text-xs opacity-70">
										{GRADE_LABEL[record.grade]()}
										{#if record.vramGb}· {m.grove_vram({ gb: record.vramGb })}{/if}
										· {m.grove_card_worth({ coins: record.coins })}
									</p>
								</div>
							</div>
						{/each}
					{/if}
				{:else if panel === 'server'}
					<!-- The server farm: boosters crafted from the rack, and the home server -->
					<div class="flex items-center justify-between gap-2">
						<p class="text-sm font-bold tabular-nums">
							{m.grove_home_server_power({ power })}
						</p>
						<span
							class="rounded-full border-2 border-ink bg-flag-blue px-2 py-0.5 text-xs font-bold text-paper tabular-nums"
						>
							{m.grove_home_server_slots({
								used: save.homeServer.filter(Boolean).length,
								total: save.homeServer.length
							})}
						</span>
					</div>
					<div class="grid grid-cols-4 gap-1.5">
						{#each save.homeServer as record, slot (slot)}
							<div
								class="flex min-w-0 flex-col items-center gap-1 rounded-lg border-2 p-1.5 text-center {record
									? 'border-ink bg-paper'
									: 'border-dashed border-ink/40 bg-paper/50'}"
							>
								{#if record}
									<GroveHardwareCard
										card={cardById(record.card)}
										mutation={record.mutation}
										size={46}
									/>
									<p class="line-clamp-2 text-[0.6rem] leading-tight font-bold">
										{cardById(record.card).name}
									</p>
									<button
										type="button"
										class="btn-chunky w-full px-1 py-0.5 text-[0.6rem]"
										onclick={() => game.uninstall(slot)}
									>
										{m.grove_home_server_remove()}
									</button>
								{:else}
									<span
										class="grid size-12 place-items-center rounded border-2 border-dashed border-ink/30"
										aria-hidden="true"
									>
										<IconServer class="size-5 opacity-40" />
									</span>
									<p class="text-[0.6rem] leading-tight font-bold opacity-60">
										{m.grove_home_server_empty()}
									</p>
								{/if}
								<p class="text-[0.55rem] leading-none opacity-50">
									{m.grove_home_server_slot({ slot: slot + 1 })}
								</p>
							</div>
						{/each}
					</div>
					<p class="-mt-1 text-xs leading-snug opacity-60">{m.grove_home_server_body()}</p>

					<h3 class="font-display text-sm font-bold uppercase opacity-70">
						{m.grove_booster_title()}
					</h3>
					{#each BOOSTER_RECIPES as recipe (recipe.id)}
						{@const running = save.boosters[recipe.id] ?? 0}
						{@const BoosterIcon = BOOSTER_TEXT[recipe.id].icon}
						<article class="flex flex-col gap-1.5 rounded-lg border-2 border-ink bg-paper p-2.5">
							<div class="flex items-center justify-between gap-2">
								<p class="flex items-center gap-1.5 font-display text-sm font-bold">
									<BoosterIcon class="size-4" aria-hidden="true" />
									{BOOSTER_TEXT[recipe.id].name()}
								</p>
								{#if running > 0}
									<span
										class="rounded-full border-2 border-ink bg-khaki px-2 py-0.5 text-[0.65rem] font-bold tabular-nums"
									>
										{m.grove_booster_left({ seconds: boosterSeconds(recipe.id) })}
									</span>
								{/if}
							</div>
							<p class="text-xs leading-snug opacity-80">
								{BOOSTER_TEXT[recipe.id].desc()}
							</p>
							<ul class="flex flex-wrap gap-1">
								{#each recipeProgress(save, recipe) as line (`${line.cost.kind ?? ''}${line.cost.rarity ?? ''}${line.cost.count}`)}
									{@const enough = line.have >= line.cost.count}
									<li
										class="rounded-full border-2 border-ink px-2 py-0.5 text-[0.65rem] font-bold tabular-nums"
										class:bg-khaki={enough}
										class:bg-sand={!enough}
										class:opacity-70={!enough}
									>
										{recipeLine(line.cost, line.have)}
									</li>
								{/each}
							</ul>
							<button
								type="button"
								class="btn-chunky w-full bg-explosion-yellow px-2 py-1 text-xs"
								disabled={!canCraft(save, recipe.id)}
								onclick={() => game.craft(recipe.id)}
							>
								{m.grove_booster_craft()}
							</button>
						</article>
					{/each}

					<h3 class="font-display text-sm font-bold uppercase opacity-70">
						{m.grove_server_rack_title()}
					</h3>
					{#if save.carry.length === 0}
						<p
							class="rounded-xl border-3 border-dashed border-ink/40 p-4 text-center text-sm opacity-70"
						>
							{m.grove_server_rack_empty()}
						</p>
					{:else}
						{#each save.carry as record, index (index)}
							{@const type = cardById(record.card)}
							<div class="flex items-center gap-2 rounded-lg border-2 border-ink bg-paper p-2">
								<GroveHardwareCard card={type} mutation={record.mutation} size={52} />
								<div class="min-w-0 flex-1">
									<p class="truncate text-sm font-bold">{type.name}</p>
									<p class="text-xs opacity-70">
										{KIND_LABEL[type.kind]()} · {RARITY_LABEL[type.rarity]()}
									</p>
								</div>
								<button
									type="button"
									class="btn-chunky shrink-0 bg-khaki px-2 py-1 text-xs"
									disabled={freeSlot(save) < 0}
									onclick={() => game.install(index)}
								>
									{m.grove_home_server_install()}
								</button>
							</div>
						{/each}
					{/if}
				{:else}
					<!-- The scrapyard and the datacenter buy what the backpack carries -->
					<p class="text-sm font-bold tabular-nums">
						{m.grove_backpack({ carried: save.carry.length, cap })}
					</p>
					<p class="-mt-1 text-xs leading-snug opacity-70">
						{panel === 'datacenter' ? m.grove_datacenter_rule() : m.grove_scraper_rule()}
					</p>
					{#if lastSale !== null}
						<p class="text-sm font-bold text-khaki" role="status">
							{m.grove_sold({ coins: lastSale })}
						</p>
					{/if}
					{#if save.carry.length === 0}
						<p
							class="rounded-xl border-3 border-dashed border-ink/40 p-6 text-center text-sm opacity-70"
						>
							{m.grove_nothing_to_sell()}
						</p>
					{:else}
						{#each save.carry as record, index (index)}
							{@const type = cardById(record.card)}
							{@const rate = panel === 'datacenter' ? DATACENTER_RATE : SELL_RATE}
							{@const takes = panel !== 'datacenter' || datacenterTakes(record)}
							<div class="flex items-center gap-2 rounded-lg border-2 border-ink bg-paper p-2">
								<GroveHardwareCard card={type} mutation={record.mutation} size={62} />
								<div class="min-w-0 flex-1">
									<p class="truncate text-sm font-bold">{type.name}</p>
									<p class="text-xs opacity-70">
										{GRADE_LABEL[record.grade]()}
										{#if record.vramGb}· {m.grove_vram({ gb: record.vramGb })}{/if}
										· {m.grove_card_worth({ coins: Math.round(record.coins * rate) })}
									</p>
									<p class="text-[0.65rem] font-bold" style:color={RARITY_SPECS[type.rarity].color}>
										{RARITY_LABEL[type.rarity]()}
									</p>
								</div>
								<button
									type="button"
									class="btn-chunky shrink-0 bg-explosion-yellow px-2 py-1 text-xs"
									disabled={!takes}
									onclick={() => {
										const sold = game.sell(index, rate);
										if (sold) lastSale = sold.coins;
									}}
								>
									{m.grove_sell({ coins: Math.round(record.coins * rate) })}
								</button>
							</div>
						{/each}
						<button
							type="button"
							class="btn-chunky bg-khaki px-4 py-1.5 text-sm"
							onclick={() => {
								const paid =
									panel === 'datacenter'
										? game.sellAll(DATACENTER_RATE, datacenterTakes)
										: game.sellAll(SELL_RATE);
								if (paid > 0) lastSale = paid;
							}}
						>
							{m.grove_sell_all()}
						</button>
					{/if}
				{/if}
			</div>
		</div>
	{/if}
</GameShell>

<style>
	.needle {
		box-shadow: 0 0 0 1px var(--color-ink);
	}
	.harvest-pulse {
		animation: harvest-pulse 1.4s ease-in-out infinite;
	}
	@keyframes harvest-pulse {
		0%,
		100% {
			box-shadow: 4px 4px 0 var(--color-ink);
		}
		50% {
			box-shadow: 6px 6px 0 var(--color-ink);
		}
	}
	.region-banner {
		animation: region-banner 2.2s ease-out forwards;
	}
	@keyframes region-banner {
		0% {
			opacity: 0;
			translate: 0 -8px;
		}
		12%,
		80% {
			opacity: 1;
			translate: 0 0;
		}
		100% {
			opacity: 0;
		}
	}
	.jacket-chip {
		animation: jacket-glow 1.6s ease-in-out infinite alternate;
	}
	@keyframes jacket-glow {
		from {
			background: #7dd3fc;
		}
		to {
			background: #bae6fd;
		}
	}
	.booster-chip {
		animation: booster-glow 1.2s ease-in-out infinite alternate;
	}
	@keyframes booster-glow {
		from {
			filter: brightness(1);
		}
		to {
			filter: brightness(1.18);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.harvest-pulse,
		.region-banner {
			animation: region-banner 2.2s ease-out forwards;
		}
		@keyframes region-banner {
			0% {
				opacity: 0;
				translate: 0 -8px;
			}
			12%,
			80% {
				opacity: 1;
				translate: 0 0;
			}
			100% {
				opacity: 0;
			}
		}
		.jacket-chip,
		.booster-chip {
			animation: none;
		}
	}
</style>
