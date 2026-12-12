/*
 * Silicon Grove store: keeps the save (coins, collection, mutations, upgrades), runs the open
 * world and the cutting minigame, and persists everything to this device after each change.
 * The page owns the frame loop and calls step(); the world itself is plain data, and only what
 * the HUD shows is mirrored into reactive state.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { vramAt, type DayPhase, type RegionId, type Weather } from '#lib/game/grove/cards.js';
import {
	acceptQuest,
	noteFind,
	noteHarvest,
	noteSale,
	noteTalk,
	turnInQuest,
	type NpcId,
	type QuestId
} from '#lib/game/grove/quests.js';
import { hiddenNear, type HiddenThing } from '#lib/game/grove/hidden.js';
import {
	craftBooster,
	harvestMultiplier,
	steadyHands,
	tickBoosters,
	type BoosterId
} from '#lib/game/grove/boosters.js';
import {
	installHardware,
	removeHardware as removeServerHardware
} from '#lib/game/grove/homeServer.js';
import {
	beginHarvest,
	buyUpgrade,
	carryCap,
	carryFind,
	cut,
	harvestRecord,
	newSave,
	parseSave,
	recordFind,
	sellAll,
	sellFind,
	stepHarvest,
	visitTown,
	type GroveSave,
	type Harvest,
	type HarvestRecord,
	type UpgradeKind
} from '#lib/game/grove/state.js';
import {
	createWorld,
	nearNpc,
	nearPortal,
	nearSite,
	nearSpawn,
	regionAt,
	surfaceSpot,
	teleport,
	phaseOf,
	movePlayer,
	stepWorld,
	takeSpawn,
	type NpcSpot,
	type Portal,
	type Site,
	PLAYER_SPEED,
	type WorldEvent,
	type WorldSpawn,
	type WorldState
} from '#lib/game/grove/world.js';
import {
	GROVE_ROOM_KEY,
	groveWorldPlayers,
	joinGroveWorld,
	leaveGroveWorld,
	publishGrovePosition,
	type GroveFriend,
	type GroveLook
} from '#lib/services/groveWorld.js';
import type { GroveFriendMarker } from '#lib/game/grove/render.js';
import { clampPlayerLevel, isRegionOpen } from '#lib/game/grove/worlds.js';
import { GROVE_SAVE_KEY } from '#lib/game/grove/storage.js';
import { localStore, type Store } from '#lib/services/storage.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';

/** How often the position goes out while walking, and at the latest while standing still */
const PING_MS = 1000;
const HEARTBEAT_MS = 6000;
/** How often the room is asked who is in it */
const POLL_MS = 1500;
/** A friend further than this from where they were drawn is moved there at once */
const SNAP_DISTANCE = 480;

export interface GroveOptions {
	storage?: Store;
	seed?: () => number;
	/** The career level at the start, so the first world already has its gates right */
	playerLevel?: number;
}

export class GroveGame {
	/** The bank: everything the player keeps between visits */
	save = $state<GroveSave>(newSave());
	/** The harvest being cut, or null */
	harvest = $state.raw<Harvest | null>(null);
	/** The finished find, waiting to be collected */
	found = $state.raw<HarvestRecord | null>(null);
	/** The find was a kind the collection had never seen */
	foundIsNew = $state(false);

	// What the HUD reads, mirrored from the world once per frame
	weather = $state<Weather>('clear');
	phase = $state<DayPhase>('day');
	buffMs = $state(0);
	jacketHere = $state(false);
	/** The closest card in reach, ready to harvest */
	near = $state.raw<WorldSpawn | null>(null);
	/** The site in reach, if any */
	site = $state.raw<Site | null>(null);
	/** The portal in reach, if any */
	portal = $state.raw<Portal | null>(null);
	/** The techbro in reach, if any */
	npc = $state.raw<NpcSpot | null>(null);
	/** The lost thing in reach, waiting to be picked up */
	hidden = $state.raw<HiddenThing | null>(null);
	/** The town last walked into, and whether that opened its portal; null between towns */
	entered = $state.raw<{ region: RegionId; opened: boolean } | null>(null);
	/** The layer being walked: the open map, or the inside of a cave */
	layer = $state<'surface' | 'underground'>('surface');
	/** The career player level, which opens the grove's worlds; nothing extra is stored for it */
	playerLevel = $state(1);
	/** The locked world the player just walked into, for the gate hint; null while walking free */
	blocked = $state.raw<RegionId | null>(null);
	/** The shared world joined, if any, and who else is in it */
	room = $state<string | null>(null);
	friends = $state.raw<GroveFriend[]>([]);
	/** Where each friend is drawn: walks smoothly to the last reported spot between two polls */
	markers: GroveFriendMarker[] = [];

	/** The walking world; plain data the page draws every frame */
	world: WorldState;

	#storage: Store;
	#random: Random;
	#move = { x: 0, y: 0 };
	/** The card the open harvest came from, and where and when it was cut */
	#spawnId: number | null = null;
	#harvestWhere: { region: RegionId; night: boolean } = { region: 'valley', night: false };
	#regionHere: RegionId | null = null;
	#look: GroveLook = { shirt: '#7c8c5c', skin: '#f6c9a0', hair: '#111111' };
	#pingMs = 0;
	#pollMs = 0;
	#polling = false;
	/** Play time since the boosters were last ticked, and saved */
	#boosterTickMs = 0;
	#boosterSaveMs = 0;
	/** The position last published, so standing still only sends a heartbeat */
	#sent = { x: -1, y: -1 };

	constructor({ storage = localStore(), seed = randomSeed, playerLevel = 1 }: GroveOptions = {}) {
		this.#storage = storage;
		this.#random = createRandom(seed());
		this.playerLevel = clampPlayerLevel(playerLevel);
		this.load();
		this.world = createWorld(this.#random, this.playerLevel);
		this.#sync();
	}

	/** Follows the career level from the page: newly reached worlds open, nothing is saved */
	setPlayerLevel(level: unknown) {
		const next = clampPlayerLevel(level);
		if (next !== this.playerLevel) this.playerLevel = next;
	}

	load() {
		const stored = this.#storage.read<unknown>(GROVE_SAVE_KEY, null);
		this.save = parseSave(stored) ?? newSave();
	}

	/** Writes the whole save; it is small, so every change persists it */
	persist() {
		this.#storage.write(GROVE_SAVE_KEY, this.save);
	}

	/** The walking direction, from the stick or the keys; x and y from -1 to 1 */
	move(x: number, y: number) {
		this.#move = { x, y };
	}

	/** One frame: the cutting marker while a harvest is open, the world otherwise */
	step(dtMs: number) {
		this.#updateRoom(dtMs);
		this.#walkFriends(dtMs);
		this.#stepBoosters(dtMs);
		if (this.harvest) {
			this.harvest = stepHarvest(this.harvest, dtMs);
			return;
		}
		if (this.found) return;
		const blocked = movePlayer(this.world, this.#move.x, this.#move.y, dtMs, this.playerLevel);
		if (blocked !== this.blocked) this.blocked = blocked;
		const sky = this.room ? { room: this.room, nowMs: Date.now() } : null;
		for (const event of stepWorld(
			this.world,
			dtMs,
			this.#random,
			this.save.upgrades,
			sky,
			this.save.boosters,
			this.playerLevel
		)) {
			this.#react(event);
		}
		this.#sync();
	}

	/**
	 * Runs the play clock and the boosters down. The HUD only shows whole seconds, so they are
	 * ticked once a second, and the save is written every few seconds while one runs.
	 */
	#stepBoosters(dtMs: number) {
		this.#boosterTickMs += Math.max(0, dtMs);
		if (this.#boosterTickMs < 1000) return;
		const elapsed = this.#boosterTickMs;
		this.#boosterTickMs = 0;
		this.save.playMs += elapsed;
		if (Object.keys(this.save.boosters).length === 0) return;
		const expired = tickBoosters(this.save.boosters, elapsed);
		this.#boosterSaveMs += elapsed;
		if (expired || this.#boosterSaveMs >= 5000) {
			this.#boosterSaveMs = 0;
			this.persist();
		}
	}

	/** Whether the backpack has room for one more find */
	get backpackFull(): boolean {
		return this.save.carry.length >= carryCap(this.save.upgrades);
	}

	/** Starts the harvest of the closest card in reach */
	harvestNearby() {
		if (this.harvest || this.found || this.backpackFull) return;
		const spawn = nearSpawn(this.world);
		if (!spawn) return;
		this.#spawnId = spawn.id;
		this.#harvestWhere = { region: spawn.region, night: this.phase === 'night' };
		this.#move = { x: 0, y: 0 };
		this.blocked = null;
		const grown = vramAt(spawn.card, this.world.elapsedMs - spawn.bornMs);
		this.harvest = beginHarvest(
			{ ...spawn, vramGb: grown },
			this.#random,
			this.save.upgrades,
			this.world.buffMs > 0,
			steadyHands(this.save.boosters)
		);
		soundManager().play('pickup', 0.5);
	}

	/** One cut at the marker's current position */
	cutNow() {
		const harvest = this.harvest;
		if (!harvest) return;
		const next = cut(harvest, this.#random, this.save.upgrades);
		this.harvest = next;
		haptic().play(0.15);
		if (next.round < next.cuts) {
			soundManager().play('blocks-place', 0.5);
			return;
		}
		this.harvest = null;
		const record = harvestRecord(next);
		// An overclock booster pays double for the same cut
		this.found = {
			...record,
			coins: Math.round(record.coins * harvestMultiplier(this.save.boosters))
		};
		this.foundIsNew = !(this.found.card in this.save.collection);
		soundManager().play(this.foundIsNew || this.found.grade === 'perfect' ? 'chime-big' : 'chime');
	}

	/** Picks up the lost thing in reach; true when it was a new one */
	findNearby(): boolean {
		const thing = this.hidden;
		if (!thing || this.save.finds.includes(thing.id)) return false;
		this.save.finds.push(thing.id);
		noteFind(this.save, thing.id);
		this.hidden = null;
		this.persist();
		soundManager().play('chime-big');
		haptic().play(0.25);
		return true;
	}

	/** Puts the find in the backpack, records it in the index and clears its card */
	collectFound() {
		const found = this.found;
		if (!found) return;
		if (!carryFind(this.save, found)) return;
		this.foundIsNew = recordFind(this.save, found);
		noteHarvest(this.save, found, this.#harvestWhere);
		if (this.#spawnId !== null) takeSpawn(this.world, this.#spawnId);
		this.#spawnId = null;
		this.found = null;
		this.persist();
	}

	/** Sells one carried find; the datacenter pays a premium for the rarer cards */
	sell(index: number, multiplier = 1): HarvestRecord | null {
		const sold = sellFind(this.save, index, multiplier);
		if (sold) {
			noteSale(this.save, sold.coins);
			this.persist();
		}
		return sold;
	}

	/** Sells everything a buyer takes and returns what it paid */
	sellAll(multiplier = 1, takes: (record: HarvestRecord) => boolean = () => true): number {
		const paid = sellAll(this.save, multiplier, takes);
		if (paid > 0) {
			noteSale(this.save, paid);
			this.persist();
		}
		return paid;
	}

	/** The room joined last time, offered again on the next visit */
	savedRoom(): string | null {
		return this.#storage.read<string | null>(GROVE_ROOM_KEY, null);
	}

	/** Joins a shared grove; false when the server is not there or the code is refused */
	async joinRoom(code: string, look: GroveLook): Promise<boolean> {
		const room = code.trim().toUpperCase();
		if (!/^[A-Z0-9]{4,12}$/.test(room)) return false;
		this.#look = look;
		const { x, y } = this.world.player;
		if (!(await joinGroveWorld(room, x, y, look))) return false;
		if (this.room && this.room !== room) void leaveGroveWorld(this.room);
		this.room = room;
		this.friends = [];
		this.markers = [];
		this.#storage.write(GROVE_ROOM_KEY, room);
		this.#sent = { x, y };
		this.#pingMs = 0;
		// Ask who is there on the very next frame
		this.#pollMs = POLL_MS;
		return true;
	}

	/** The look friends see; a change goes out with the next position */
	setLook(look: GroveLook) {
		this.#look = look;
		this.#sent = { x: -1, y: -1 };
	}

	/** Leaves the room for good: friends stop seeing the player and the next visit plays alone */
	leaveRoom() {
		this.disconnect();
		this.#storage.remove(GROVE_ROOM_KEY);
	}

	/** Steps out of the room for now (the page closes); the next visit joins it again */
	disconnect() {
		if (this.room) void leaveGroveWorld(this.room);
		this.room = null;
		this.friends = [];
		this.markers = [];
	}

	/** Publishes the position and asks who else is in the room, on their own clocks */
	#updateRoom(dtMs: number) {
		const room = this.room;
		if (!room) return;
		this.#pingMs += dtMs;
		const { x, y } = surfaceSpot(this.world);
		const moved = Math.hypot(x - this.#sent.x, y - this.#sent.y) >= 2;
		if ((moved && this.#pingMs >= PING_MS) || this.#pingMs >= HEARTBEAT_MS) {
			this.#pingMs = 0;
			this.#sent = { x, y };
			void publishGrovePosition(room, x, y, this.#look);
		}
		this.#pollMs += dtMs;
		if (this.#pollMs >= POLL_MS && !this.#polling) {
			this.#pollMs = 0;
			this.#polling = true;
			void groveWorldPlayers(room)
				.then((players) => {
					if (this.room !== room) return;
					this.#placeFriends(players);
					// The panel and the badge only re-render when who is there changes
					if (!sameFriends(this.friends, players)) this.friends = players;
				})
				.finally(() => {
					this.#polling = false;
				});
		}
	}

	/** Lines the drawn friends up with a fresh poll: new ones appear where they are */
	#placeFriends(players: GroveFriend[]) {
		const drawn = new Map(this.markers.map((marker) => [marker.id, marker]));
		this.markers = players.map((player) => {
			const marker = drawn.get(player.id);
			if (!marker || Math.hypot(player.x - marker.x, player.y - marker.y) > SNAP_DISTANCE) {
				return { ...player, targetX: player.x, targetY: player.y, moving: false };
			}
			marker.targetX = player.x;
			marker.targetY = player.y;
			marker.name = player.name;
			marker.shirt = player.shirt;
			marker.skin = player.skin;
			marker.hair = player.hair;
			return marker;
		});
	}

	/** Walks every drawn friend towards where they were last seen, a little faster than walking */
	#walkFriends(dtMs: number) {
		const step = (PLAYER_SPEED * 1.25 * Math.min(dtMs, 50)) / 1000;
		for (const marker of this.markers) {
			const dx = marker.targetX - marker.x;
			const dy = marker.targetY - marker.y;
			const distance = Math.hypot(dx, dy);
			marker.moving = distance > 1;
			if (!marker.moving) continue;
			const share = Math.min(1, step / distance);
			marker.x += dx * share;
			marker.y += dy * share;
		}
	}

	/** Travels through the portal in reach to an opened town's portal */
	travel(region: RegionId): boolean {
		if (!this.portal || !this.save.visited.includes(region)) return false;
		if (!isRegionOpen(region, this.playerLevel)) return false;
		if (region === this.portal.region) return false;
		teleport(this.world, region);
		// Friends see the jump on their next poll instead of a slow walk across the map
		this.#sent = { x: -1, y: -1 };
		this.#pingMs = HEARTBEAT_MS;
		this.#sync();
		soundManager().play('chime-big', 0.6);
		haptic().play(0.25);
		return true;
	}

	/** A word with a techbro: settles errands that sent the player here */
	talk(npc: NpcId): QuestId[] {
		const settled = noteTalk(this.save, npc);
		if (settled.length) {
			this.persist();
			soundManager().play('chime');
		}
		return settled;
	}

	accept(id: QuestId): boolean {
		const ok = acceptQuest(this.save, id);
		if (ok) {
			this.persist();
			soundManager().play('pickup', 0.6);
		}
		return ok;
	}

	turnIn(id: QuestId): boolean {
		const ok = turnInQuest(this.save, id);
		if (ok) {
			this.persist();
			soundManager().play('chime-big');
			haptic().play(0.3);
		}
		return ok;
	}

	buy(kind: UpgradeKind, playerLevel = 1): boolean {
		const bought = buyUpgrade(this.save, kind, playerLevel);
		if (bought) {
			this.persist();
			soundManager().play('chime');
		}
		return bought;
	}

	/** Spends racked cards on a booster; false when the rack is short of the recipe */
	craft(id: BoosterId): boolean {
		const crafted = craftBooster(this.save, id);
		if (crafted) {
			this.#boosterTickMs = 0;
			this.persist();
			soundManager().play('chime');
			haptic().play(0.2);
		}
		return crafted;
	}

	/** Moves a racked card into the home server; false when the slot is taken */
	install(carryIndex: number, slot?: number): boolean {
		const installed = installHardware(this.save, carryIndex, slot);
		if (installed) {
			this.persist();
			soundManager().play('blocks-place', 0.6);
		}
		return installed;
	}

	/** Pulls a card out of the home server back into the rack */
	uninstall(slot: number): boolean {
		const removed = removeServerHardware(this.save, slot);
		if (removed) {
			this.persist();
			soundManager().play('pickup', 0.6);
		}
		return removed;
	}

	#react(event: WorldEvent) {
		if (event === 'jacket-appeared') soundManager().play('war-escalate', 0.5);
		else if (event === 'jacket-claimed') {
			soundManager().play('chime-big');
			haptic().play(0.3);
		} else if (event === 'cave-entered') {
			soundManager().play('blocks-place', 0.5);
			haptic().play(0.2);
		} else if (event === 'cave-left') {
			soundManager().play('chime', 0.5);
		}
	}

	#sync() {
		this.weather = this.world.weather;
		this.phase = phaseOf(this.world.clockMs);
		this.buffMs = this.world.buffMs;
		this.jacketHere = this.world.jacket !== null;
		this.layer = this.world.layer;
		const { x, y } = this.world.player;
		const underground = this.world.layer === 'underground';
		this.near = nearSpawn(this.world);
		this.site = underground ? null : nearSite(x, y);
		this.portal = underground ? null : nearPortal(x, y);
		this.npc = underground ? null : nearNpc(x, y);
		this.hidden = underground ? null : hiddenNear(x, y, this.save.finds);
		const region = underground ? null : regionAt(x, y);
		if (region !== this.#regionHere) {
			this.#regionHere = region;
			if (region) {
				const opened = isRegionOpen(region, this.playerLevel) && visitTown(this.save, region);
				if (opened) this.persist();
				this.entered = { region, opened };
			} else this.entered = null;
		}
	}
}

/** Whether two polls list the same friends with the same names and looks */
function sameFriends(a: readonly GroveFriend[], b: readonly GroveFriend[]): boolean {
	if (a.length !== b.length) return false;
	return a.every((friend, i) => {
		const other = b[i]!;
		return (
			friend.id === other.id &&
			friend.name === other.name &&
			friend.shirt === other.shirt &&
			friend.skin === other.skin &&
			friend.hair === other.hair
		);
	});
}
