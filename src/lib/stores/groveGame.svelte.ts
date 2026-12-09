/*
 * Silicon Grove store: keeps the save (coins, collection, mutations, upgrades), runs the open
 * world and the cutting minigame, and persists everything to this device after each change.
 * The page owns the frame loop and calls step(); the world itself is plain data, and only what
 * the HUD shows is mirrored into reactive state.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import type { DayPhase, RegionId, Weather } from '#lib/game/grove/cards.js';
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
	type GroveSave,
	type Harvest,
	type HarvestRecord,
	type UpgradeKind
} from '#lib/game/grove/state.js';
import {
	createWorld,
	nearSite,
	nearSpawn,
	phaseOf,
	movePlayer,
	stepWorld,
	takeSpawn,
	type Site,
	type WorldEvent,
	type WorldSpawn,
	type WorldState
} from '#lib/game/grove/world.js';
import {
	groveWorldPlayers,
	joinGroveWorld,
	publishGrovePosition,
	type GroveFriend,
	type GroveLook
} from '#lib/services/groveWorld.js';
import { localStore, type Store } from '#lib/services/storage.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';

export const GROVE_SAVE_KEY = 'grove:save:v1';
export const GROVE_ROOM_KEY = 'grove:room';
/** How often the position goes out and the room is asked who is in it */
const PING_MS = 2000;
const POLL_MS = 3000;

export interface GroveOptions {
	storage?: Store;
	seed?: () => number;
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
	/** The shared world joined, if any, and who else is in it */
	room = $state<string | null>(null);
	friends = $state.raw<GroveFriend[]>([]);

	/** The walking world; plain data the page draws every frame */
	world: WorldState;

	#storage: Store;
	#random: Random;
	#move = { x: 0, y: 0 };
	/** The card the open harvest came from */
	#spawnId: number | null = null;
	#look: GroveLook = { shirt: '#7c8c5c', skin: '#f6c9a0', hair: '#111111' };
	#pingMs = 0;
	#pollMs = 0;
	#polling = false;

	constructor({ storage = localStore(), seed = randomSeed }: GroveOptions = {}) {
		this.#storage = storage;
		this.#random = createRandom(seed());
		this.load();
		this.world = createWorld(this.#random);
		this.#sync();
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
		if (this.harvest) {
			this.harvest = stepHarvest(this.harvest, dtMs);
			return;
		}
		if (this.found) return;
		movePlayer(this.world, this.#move.x, this.#move.y, dtMs);
		for (const event of stepWorld(this.world, dtMs, this.#random, this.save.upgrades)) {
			this.#react(event);
		}
		this.#sync();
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
		this.#move = { x: 0, y: 0 };
		this.harvest = beginHarvest(spawn, this.#random, this.save.upgrades, this.world.buffMs > 0);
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
		this.found = harvestRecord(next);
		this.foundIsNew = !(this.found.card in this.save.collection);
		soundManager().play(this.foundIsNew || this.found.grade === 'perfect' ? 'chime-big' : 'chime');
	}

	/** Puts the find in the backpack, records it in the index and clears its card */
	collectFound() {
		const found = this.found;
		if (!found) return;
		if (!carryFind(this.save, found)) return;
		this.foundIsNew = recordFind(this.save, found);
		if (this.#spawnId !== null) takeSpawn(this.world, this.#spawnId);
		this.#spawnId = null;
		this.found = null;
		this.persist();
	}

	/** Sells one carried find; the datacenter pays a premium for the rarer cards */
	sell(index: number, multiplier = 1): HarvestRecord | null {
		const sold = sellFind(this.save, index, multiplier);
		if (sold) this.persist();
		return sold;
	}

	/** Sells everything a buyer takes and returns what it paid */
	sellAll(multiplier = 1, takes: (record: HarvestRecord) => boolean = () => true): number {
		const paid = sellAll(this.save, multiplier, takes);
		if (paid > 0) this.persist();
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
		if (!(await joinGroveWorld(room))) return false;
		this.room = room;
		this.#storage.write(GROVE_ROOM_KEY, room);
		this.#pingMs = PING_MS;
		this.#pollMs = POLL_MS;
		return true;
	}

	leaveRoom() {
		this.room = null;
		this.friends = [];
		this.#storage.remove(GROVE_ROOM_KEY);
	}

	/** Publishes the position and asks who else is in the room, on their own clocks */
	#updateRoom(dtMs: number) {
		const room = this.room;
		if (!room) return;
		this.#pingMs += dtMs;
		if (this.#pingMs >= PING_MS) {
			this.#pingMs = 0;
			void publishGrovePosition(room, this.world.player.x, this.world.player.y, this.#look);
		}
		this.#pollMs += dtMs;
		if (this.#pollMs >= POLL_MS && !this.#polling) {
			this.#pollMs = 0;
			this.#polling = true;
			void groveWorldPlayers(room)
				.then((players) => {
					if (this.room === room) this.friends = players;
				})
				.finally(() => {
					this.#polling = false;
				});
		}
	}

	buy(kind: UpgradeKind): boolean {
		const bought = buyUpgrade(this.save, kind);
		if (bought) {
			this.persist();
			soundManager().play('chime');
		}
		return bought;
	}

	#react(event: WorldEvent) {
		if (event === 'jacket-appeared') soundManager().play('war-escalate', 0.5);
		else if (event === 'jacket-claimed') {
			soundManager().play('chime-big');
			haptic().play(0.3);
		}
	}

	#sync() {
		this.weather = this.world.weather;
		this.phase = phaseOf(this.world.clockMs);
		this.buffMs = this.world.buffMs;
		this.jacketHere = this.world.jacket !== null;
		this.near = nearSpawn(this.world);
		this.site = nearSite(this.world.player.x, this.world.player.y);
	}
}
