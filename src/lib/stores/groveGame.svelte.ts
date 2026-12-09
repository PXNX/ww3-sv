/*
 * Silicon Grove store: keeps the save (coins, collection, mutations, upgrades), runs a trip and the
 * cutting minigame, and persists everything to this device after each change.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import type { RegionId } from '#lib/game/grove/cards.js';
import {
	beginHarvest,
	buyUpgrade,
	collect,
	createTrip,
	cut,
	harvestRecord,
	newSave,
	parseSave,
	stepHarvest,
	tripDone,
	tripHaul,
	type GroveSave,
	type Harvest,
	type HarvestRecord,
	type Trip,
	type UpgradeKind
} from '#lib/game/grove/state.js';
import { localStore, type Store } from '#lib/services/storage.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';

export const GROVE_SAVE_KEY = 'grove:save:v1';

export interface GroveOptions {
	storage?: Store;
	seed?: () => number;
}

export class GroveGame {
	/** The bank: everything the player keeps between trips */
	save = $state<GroveSave>(newSave());
	trip = $state.raw<Trip | null>(null);
	/** The harvest being cut, or null */
	harvest = $state.raw<Harvest | null>(null);
	/** The plot the harvest came from */
	harvestPlot = $state<number | null>(null);
	/** The finished find, waiting to be collected */
	found = $state.raw<HarvestRecord | null>(null);
	/** The find was a kind the collection had never seen */
	foundIsNew = $state(false);

	#storage: Store;
	#random: Random;
	#raf: number | null = null;
	#last = 0;

	constructor({ storage = localStore(), seed = randomSeed }: GroveOptions = {}) {
		this.#storage = storage;
		this.#random = createRandom(seed());
		this.load();
	}

	load() {
		const stored = this.#storage.read<unknown>(GROVE_SAVE_KEY, null);
		this.save = parseSave(stored) ?? newSave();
	}

	/** Writes the whole save; it is small, so every change persists it */
	persist() {
		this.#storage.write(GROVE_SAVE_KEY, this.save);
	}

	/** Starts a trip into a region the collection has opened */
	startTrip(region: RegionId) {
		this.trip = createTrip(region, this.#random, this.save.upgrades);
		this.save.trips += 1;
		this.persist();
	}

	/**
	 * Taps a plot: an empty one is simply gone, a growing card starts its harvest. Does nothing
	 * while a harvest or a find is on screen.
	 */
	tapPlot(index: number) {
		const trip = this.trip;
		if (!trip || this.harvest || this.found) return;
		const spawn = trip.plots[index];
		if (spawn === undefined) return;
		if (spawn === null) {
			// Raw state does not see a deep change, so the field is replaced
			const plots = [...trip.plots];
			plots[index] = null;
			this.trip = { ...trip, plots };
			return;
		}
		this.harvestPlot = index;
		this.harvest = beginHarvest(spawn, this.#random, this.save.upgrades);
		this.#startLoop();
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
		this.#stopLoop();
		this.harvest = null;
		this.found = harvestRecord(next);
		this.foundIsNew = !(this.found.card in this.save.collection);
		soundManager().play(this.foundIsNew || this.found.grade === 'perfect' ? 'chime-big' : 'chime');
	}

	/** Banks the find in the collection and clears its plot */
	collectFound() {
		const found = this.found;
		if (!found || !this.trip) return;
		this.foundIsNew = collect(this.save, found);
		const trip = this.trip;
		const plots = [...trip.plots];
		if (this.harvestPlot !== null) plots[this.harvestPlot] = null;
		this.trip = { ...trip, plots, records: [...trip.records, found] };
		this.harvestPlot = null;
		this.found = null;
		this.persist();
	}

	/** Ends the trip and keeps the best haul on record */
	leaveTrip() {
		if (!this.trip) return;
		this.save.bestHaul = Math.max(this.save.bestHaul, tripHaul(this.trip));
		this.trip = null;
		this.harvest = null;
		this.found = null;
		this.harvestPlot = null;
		this.#stopLoop();
		this.persist();
	}

	/** Whether every plot of the trip is harvested */
	tripFinished(): boolean {
		return this.trip ? tripDone(this.trip) : false;
	}

	haul(): number {
		return this.trip ? tripHaul(this.trip) : 0;
	}

	buy(kind: UpgradeKind): boolean {
		const bought = buyUpgrade(this.save, kind);
		if (bought) {
			this.persist();
			soundManager().play('chime');
		}
		return bought;
	}

	destroy() {
		this.#stopLoop();
	}

	#startLoop() {
		this.#stopLoop();
		this.#last = performance.now();
		this.#raf = requestAnimationFrame(this.#loop);
	}

	#loop = () => {
		if (!this.harvest) return;
		const now = performance.now();
		const dt = Math.min(50, now - this.#last);
		this.#last = now;
		this.harvest = stepHarvest(this.harvest, dt);
		this.#raf = requestAnimationFrame(this.#loop);
	};

	#stopLoop() {
		if (this.#raf !== null) {
			cancelAnimationFrame(this.#raf);
			this.#raf = null;
		}
	}
}
