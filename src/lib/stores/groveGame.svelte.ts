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
	collect,
	cut,
	harvestRecord,
	newSave,
	parseSave,
	stepHarvest,
	type GroveSave,
	type Harvest,
	type HarvestRecord,
	type UpgradeKind
} from '#lib/game/grove/state.js';
import {
	createWorld,
	nearSpawn,
	phaseOf,
	movePlayer,
	stepWorld,
	takeSpawn,
	type WorldEvent,
	type WorldSpawn,
	type WorldState
} from '#lib/game/grove/world.js';
import { localStore, type Store } from '#lib/services/storage.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';

export const GROVE_SAVE_KEY = 'grove:save:v1';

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

	/** The walking world; plain data the page draws every frame */
	world: WorldState;

	#storage: Store;
	#random: Random;
	#move = { x: 0, y: 0 };
	/** The card the open harvest came from */
	#spawnId: number | null = null;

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

	/** Starts the harvest of the closest card in reach */
	harvestNearby() {
		if (this.harvest || this.found) return;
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

	/** Banks the find in the collection and clears its card from the field */
	collectFound() {
		const found = this.found;
		if (!found) return;
		this.foundIsNew = collect(this.save, found);
		if (this.#spawnId !== null) takeSpawn(this.world, this.#spawnId);
		this.#spawnId = null;
		this.found = null;
		this.persist();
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
	}
}
