/*
 * Silicon Grove store: keeps the save (coins, collection, mutations, upgrades), runs the open
 * world and the cutting minigame, and persists everything to this device after each change.
 * The page owns the frame loop and calls step(); the world itself is plain data, and only what
 * the HUD shows is mirrored into reactive state.
 *
 * With a squad the open map is shared over a co-op session (see #lib/game/grove/online.ts):
 * whoever keeps the match grows the cards and sends the world, the others mirror it, and a card
 * is only cut after the keeper granted it. The save stays this device's own.
 */
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import {
	cardById,
	cardsOf,
	vramAt,
	type DayPhase,
	type RegionId,
	type Weather
} from '#lib/game/grove/cards.js';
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
	claimRegionReward,
	cut,
	harvestRecord,
	newSave,
	parseSave,
	recordFind,
	regionReward,
	sellAll,
	sellFind,
	stepHarvest,
	streakMultiplier,
	visitTown,
	type GroveSave,
	type Harvest,
	type HarvestRecord,
	type UpgradeKind
} from '#lib/game/grove/state.js';
import {
	createWorld,
	inLake,
	leaveCave,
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
	JACKET_BUFF_MS,
	WORLD_HEIGHT,
	WORLD_WIDTH,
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
import {
	CLAIM_TTL_MS,
	FIELD_EVERY_MS,
	GONE_MS,
	GROVE_COOP_VERSION,
	applySnap,
	claimSpawn,
	expireClaims,
	fieldSignature,
	groveCodec,
	meOf,
	releaseClaimsOf,
	releaseSpawn,
	resolveAct,
	snapOf,
	type GroveAct,
	type GroveMatchInfo,
	type GroveMe,
	type GroveSnap
} from '#lib/game/grove/online.js';
import {
	CoopSession,
	squadLink,
	type CoopLink,
	type CoopOffer
} from '#lib/game/coop/session.svelte.js';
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
/** A claim the keeper did not answer is sent again after this, and given up after the next */
const CLAIM_RETRY_MS = 1200;
const CLAIM_GIVE_UP_MS = 6000;
/** A joined match whose world never arrived is left for a world of the player's own */
const JOIN_TIMEOUT_MS = 6000;
/** Reaching the jacket is reported to the keeper at most this often */
const JACKET_ASK_MS = 1000;

const MATCH_INFO: GroveMatchInfo = { v: GROVE_COOP_VERSION };

export type GroveCoop = CoopSession<GroveMatchInfo, GroveMe, GroveSnap, GroveAct>;

/** The shared card being cut, and whether the keeper granted it yet */
interface Claim {
	id: number;
	/** The match it was asked in; a claim from another match means nothing */
	match: string | null;
	granted: boolean;
	/** When it was asked, and last sent, by the store's clock */
	at: number;
	sentAt: number;
}

export interface GroveOptions {
	storage?: Store;
	seed?: () => number;
	/** The career level at the start, so the first world already has its gates right */
	playerLevel?: number;
	/** The line to the squad; the squad relay by default, a fake in tests */
	coop?: CoopLink;
	/** The wall clock, for the co-op frames */
	now?: () => number;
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
	/** Squad mates in the shared world, drawn like friends and walked between their frames */
	mates: GroveFriendMarker[] = [];
	/** The shared world with the squad; outside a squad it simply runs solo */
	readonly coop: GroveCoop;
	/** A mate was first to the card being cut; the page shows it for a moment */
	coopNotice = $state.raw<{ kind: 'taken'; at: number } | null>(null);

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
	#now: () => number;
	#coopOpen = false;
	/** The shared card being cut, while one is */
	#claim: Claim | null = null;
	/** The find waits for the keeper's grant before it goes into the rack */
	#collectWhenGranted = false;
	/** Cards collected here a moment ago, kept out of snapshots until the keeper has heard */
	#gone = new Map<number, number>();
	/** Each mate's career level: the keeper grows cards in every world someone can walk */
	#mateLevels = new Map<string, number>();
	#fieldSig = '';
	#fieldAt = Number.NEGATIVE_INFINITY;
	#jacketAskedAt = Number.NEGATIVE_INFINITY;
	#joinedAt = 0;
	/** Just joined: the player is put next to the keeper once their avatar is heard */
	#placeNear = false;

	constructor({
		storage = localStore(),
		seed = randomSeed,
		playerLevel = 1,
		coop,
		now = () => Date.now()
	}: GroveOptions = {}) {
		this.#storage = storage;
		this.#random = createRandom(seed());
		this.#now = now;
		this.playerLevel = clampPlayerLevel(playerLevel);
		this.load();
		this.world = createWorld(this.#random, this.playerLevel);
		this.coop = new CoopSession(groveCodec, coop ?? squadLink(), now);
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

	/**
	 * One frame: the cutting marker while a harvest is open, the world otherwise. Alone the world
	 * waits while a card is cut; shared with mates it runs on, with the player standing still.
	 */
	step(dtMs: number) {
		this.#updateRoom(dtMs);
		this.#walkFriends(dtMs);
		this.#stepBoosters(dtMs);
		const busy = this.harvest !== null || this.found !== null;
		if (this.harvest) this.harvest = stepHarvest(this.harvest, dtMs);
		if (!busy || this.coop.shared) this.#stepWorld(dtMs, busy);
		this.#stepCoop();
	}

	#stepWorld(dtMs: number, busy: boolean) {
		const blocked = movePlayer(
			this.world,
			busy ? 0 : this.#move.x,
			busy ? 0 : this.#move.y,
			dtMs,
			this.playerLevel
		);
		if (!busy && blocked !== this.blocked) this.blocked = blocked;
		const keeping = this.#keeping;
		const sky = keeping && this.room ? { room: this.room, nowMs: Date.now() } : null;
		for (const event of stepWorld(
			this.world,
			dtMs,
			this.#random,
			this.save.upgrades,
			sky,
			this.save.boosters,
			keeping ? this.#spawnLevel() : this.playerLevel,
			!keeping
		)) {
			this.#react(event);
		}
		if (keeping) expireClaims(this.world, CLAIM_TTL_MS, this.#claim ? this.coop.you : undefined);
		this.#sync();
	}

	/** This device runs the world: alone, outside a match, or as the match's keeper */
	get #keeping(): boolean {
		return !this.coop.inMatch || this.coop.keeping;
	}

	/** Whether the open map is shared through a match right now (even before mates arrive) */
	get #matched(): boolean {
		return this.coop.inMatch;
	}

	/** The highest level in the match: the keeper grows cards in every world someone can walk */
	#spawnLevel(): number {
		let level = this.playerLevel;
		if (!this.coop.shared) return level;
		for (const other of this.#mateLevels.values()) level = Math.max(level, other);
		return level;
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

	/** What collecting the open find pays for completing its region's index, if it does */
	get pendingRegionReward(): number {
		const found = this.found;
		if (!found) return 0;
		const region = cardById(found.card).region;
		if (this.save.rewardedRegions.includes(region)) return 0;
		const missing = cardsOf(region).filter((card) => !(card.id in this.save.collection));
		return missing.length === 1 && missing[0]!.id === found.card ? regionReward(region) : 0;
	}

	/** Starts the harvest of the closest card in reach */
	harvestNearby() {
		if (this.harvest || this.found || this.backpackFull) return;
		const spawn = nearSpawn(this.world, this.coop.you);
		if (!spawn) return;
		if (!spawn.underground && !isRegionOpen(spawn.region, this.playerLevel)) return;
		// A card on the shared map is the keeper's to give: the cutting starts at once, and a
		// mate who was first turns it down before the find can go into the rack
		this.#claim = null;
		this.#collectWhenGranted = false;
		if (!spawn.underground && this.#matched) {
			const now = this.#now();
			const claim: Claim = {
				id: spawn.id,
				match: this.coop.matchId,
				granted: false,
				at: now,
				sentAt: now
			};
			this.#claim = claim;
			if (this.coop.keeping) {
				if (!claimSpawn(this.world, spawn.id, this.coop.you)) {
					this.#claim = null;
					return;
				}
				claim.granted = true;
			} else {
				this.#sendToKeeper({ t: 'claim', id: spawn.id });
			}
		}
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
		// An overclock booster pays double for the same cut, and a good cut carries the streak's
		// bonus; a rough one pays none and breaks it
		const streak = record.grade === 'rough' ? 1 : streakMultiplier(this.save.streak);
		this.found = {
			...record,
			coins: Math.round(record.coins * harvestMultiplier(this.save.boosters) * streak)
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
		const claim = this.#claim;
		const current = claim !== null && claim.match === this.coop.matchId;
		// The keeper has not answered yet: the find goes in the moment it grants the card
		if (current && !claim.granted) {
			this.#collectWhenGranted = true;
			return;
		}
		if (!carryFind(this.save, found)) return;
		this.foundIsNew = recordFind(this.save, found);
		noteHarvest(this.save, found, this.#harvestWhere);
		if (claimRegionReward(this.save, found.card) > 0) {
			soundManager().play('chime-big');
			haptic().play(0.35);
		}
		if (this.#spawnId !== null) {
			if (current && !this.coop.keeping) {
				this.#sendToKeeper({ t: 'take', id: this.#spawnId });
				this.#gone.set(this.#spawnId, this.#now());
				takeSpawn(this.world, this.#spawnId);
			} else if (claim === null || current) {
				// A claim from a match left since means the card is not in this world
				takeSpawn(this.world, this.#spawnId);
			}
		}
		this.#claim = null;
		this.#collectWhenGranted = false;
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
		for (const marker of this.mates.length ? [...this.markers, ...this.mates] : this.markers) {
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

	// -- The squad's shared world -----------------------------------------------------------------

	/**
	 * Starts sharing the world with the squad: the player keeps a match of their own right away,
	 * so mates can join it, and a mate's running match shows up in `coop.offers` to join instead.
	 * Nobody has to host: whoever is in the grove first simply keeps the world.
	 */
	coopOpen() {
		this.#coopOpen = true;
		this.coop.open({
			onSnap: (snap) => this.#onSnap(snap),
			onMe: (me, from) => this.#onMe(me, from),
			onAct: (act, from) => this.#onAct(act, from),
			onPeerGone: (id) => this.#onPeerGone(id),
			onKeeper: (keeping) => this.#onKeeper(keeping)
		});
		if (!this.coop.inMatch) this.coop.host(MATCH_INFO);
	}

	/** Leaves the shared world (the page closes); mates play on without this player */
	coopClose() {
		this.#coopOpen = false;
		this.#giveUpHarvest();
		this.coop.close();
		this.mates = [];
		this.#mateLevels.clear();
	}

	/** Joins a mate's running match: their world replaces this one, the save stays */
	joinMatch(offer: CoopOffer<GroveMatchInfo>) {
		if (this.coop.matchId === offer.matchId) return;
		this.#giveUpHarvest();
		this.coop.join(offer);
		this.#joinedAt = this.#now();
		this.#placeNear = true;
		this.#gone.clear();
		this.#fieldSig = '';
		// The mate's field arrives with their next frame; until then the open map stays empty
		this.world.spawns = this.world.spawns.filter((spawn) => spawn.underground);
		this.world.jacket = null;
		this.#sync();
	}

	/** Gives up a cut in progress, so the card is free for the others again */
	#giveUpHarvest() {
		const claim = this.#claim;
		if (this.harvest) {
			this.harvest = null;
			this.#spawnId = null;
			if (claim && claim.match === this.coop.matchId) this.#release(claim.id);
			this.#claim = null;
		} else if (this.found && claim && !claim.granted) {
			// Finished, but never granted: it may well be a mate's
			this.found = null;
			this.#spawnId = null;
			this.#release(claim.id);
			this.#claim = null;
		}
		this.#collectWhenGranted = false;
	}

	#release(id: number) {
		if (this.coop.keeping) releaseSpawn(this.world, id, this.coop.you);
		else this.#sendToKeeper({ t: 'drop', id });
	}

	#sendToKeeper(act: GroveAct) {
		const keeper = this.coop.keeper;
		if (keeper === null || keeper === this.coop.you) return;
		this.coop.send(act, keeper);
	}

	/** The co-op part of a frame: retries, timeouts, and the frame to the squad */
	#stepCoop() {
		if (!this.#coopOpen) return;
		const now = this.#now();
		for (const [id, at] of this.#gone) if (now - at > GONE_MS) this.#gone.delete(id);
		const claim = this.#claim;
		if (claim && !claim.granted) {
			if (claim.match !== this.coop.matchId) this.#denied(claim.id);
			else if (this.coop.keeping) {
				// The keeper went quiet and this player took over: settle it here
				if (claimSpawn(this.world, claim.id, this.coop.you)) this.#granted(claim.id);
				else this.#denied(claim.id);
			} else if (now - claim.at > CLAIM_GIVE_UP_MS) this.#denied(claim.id);
			else if (now - claim.sentAt > CLAIM_RETRY_MS) {
				claim.sentAt = now;
				this.#sendToKeeper({ t: 'claim', id: claim.id });
			}
		}
		// A joined match whose world never came: back to a world of the player's own
		if (this.coop.inMatch && !this.coop.synced && now - this.#joinedAt > JOIN_TIMEOUT_MS) {
			this.#placeNear = false;
			this.coop.host(MATCH_INFO);
		} else if (!this.coop.inMatch) {
			this.coop.host(MATCH_INFO);
		}
		this.coop.tick(
			() => this.#me(),
			() => this.#snap()
		);
	}

	#me(): GroveMe {
		return meOf(this.world, surfaceSpot(this.world), this.playerLevel, this.#look);
	}

	/** The world for the mates; the whole field only when it changed or a second has passed */
	#snap(): GroveSnap {
		const now = this.#now();
		const signature = fieldSignature(this.world);
		const withField = signature !== this.#fieldSig || now - this.#fieldAt >= FIELD_EVERY_MS;
		if (withField) {
			this.#fieldSig = signature;
			this.#fieldAt = now;
		}
		return snapOf(this.world, withField);
	}

	#onSnap(snap: GroveSnap) {
		if (this.coop.keeping) return;
		applySnap(this.world, snap, new Set(this.#gone.keys()));
		this.#sync();
	}

	#onMe(me: GroveMe, from: string) {
		this.#mateLevels.set(from, me.lv);
		const name = this.coop.nameOf(from);
		const [shirt, skin, hair] = me.c;
		const index = this.mates.findIndex((mate) => mate.id === from);
		const mate = this.mates[index];
		if (!mate || Math.hypot(me.x - mate.x, me.y - mate.y) > SNAP_DISTANCE) {
			const fresh: GroveFriendMarker = {
				id: from,
				name,
				x: me.x,
				y: me.y,
				targetX: me.x,
				targetY: me.y,
				moving: false,
				shirt,
				skin,
				hair
			};
			this.mates = mate
				? this.mates.map((entry, i) => (i === index ? fresh : entry))
				: [...this.mates, fresh];
		} else {
			mate.targetX = me.x;
			mate.targetY = me.y;
			mate.name = name;
			mate.shirt = shirt;
			mate.skin = skin;
			mate.hair = hair;
		}
		if (this.#placeNear && from === this.coop.keeper) {
			this.#placeNear = false;
			this.#stepNextTo(me);
		}
	}

	/** Just joined: steps out next to the keeper, when they walk somewhere this player may go */
	#stepNextTo(me: GroveMe) {
		if (me.u === 1) return;
		const region = regionAt(me.x, me.y);
		if (region && !isRegionOpen(region, this.playerLevel)) return;
		if (this.world.layer === 'underground') leaveCave(this.world);
		const x = Math.min(WORLD_WIDTH - 40, Math.max(40, me.x + 44));
		const y = Math.min(WORLD_HEIGHT - 40, Math.max(40, me.y + 24));
		const free = !inLake(x, y);
		this.world.player.x = free ? x : me.x;
		this.world.player.y = free ? y : me.y;
		this.world.player.moving = false;
		this.#sent = { x: -1, y: -1 };
		this.#sync();
	}

	#onAct(act: GroveAct, from: string) {
		const fromKeeper = from === this.coop.keeper;
		if (act.t === 'grant' || act.t === 'deny') {
			if (!fromKeeper || this.#claim?.id !== act.id || this.#claim.granted) return;
			if (act.t === 'grant') this.#granted(act.id);
			else this.#denied(act.id);
			return;
		}
		if (act.t === 'buff') {
			if (!fromKeeper) return;
			this.world.buffMs = JACKET_BUFF_MS;
			this.world.jacket = null;
			soundManager().play('chime-big');
			haptic().play(0.3);
			this.#sync();
			return;
		}
		if (!this.coop.keeping) return;
		const sky = this.room ? { room: this.room, nowMs: Date.now() } : null;
		const outcome = resolveAct(this.world, act, from, sky);
		for (const reply of outcome.replies) this.coop.send(reply.act, reply.to);
		if (outcome.jacket) {
			// A mate reached the jacket: the keeper's own buff is set, the others get theirs
			soundManager().play('chime-big');
			haptic().play(0.3);
		}
		this.#sync();
	}

	#granted(id: number) {
		const claim = this.#claim;
		if (!claim || claim.id !== id) return;
		claim.granted = true;
		if (this.#collectWhenGranted) this.collectFound();
	}

	/** A mate was first: the cut stops, and the card is theirs */
	#denied(id: number) {
		if (this.#claim?.id !== id) return;
		this.#claim = null;
		this.#collectWhenGranted = false;
		if (this.#spawnId === id) {
			this.harvest = null;
			this.found = null;
			this.#spawnId = null;
		}
		this.coopNotice = { kind: 'taken', at: this.#now() };
		soundManager().play('pickup', 0.4);
	}

	#onPeerGone(id: string) {
		this.mates = this.mates.filter((mate) => mate.id !== id);
		this.#mateLevels.delete(id);
		// Whatever they were cutting is free again (matters once this player keeps the world)
		releaseClaimsOf(this.world, id);
	}

	#onKeeper(keeping: boolean) {
		if (!keeping) return;
		// Taking over from the last snapshot: the field is new to this clock, so every claim
		// starts its time again, and the full field goes out with the first frame
		for (const spawn of this.world.spawns) {
			if (spawn.claimedBy !== undefined) spawn.claimedAt = this.world.elapsedMs;
		}
		this.#fieldSig = '';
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
			// One touch buffs the whole match
			if (this.coop.shared) this.coop.send({ t: 'buff' });
		} else if (event === 'jacket-reached') {
			const now = this.#now();
			if (now - this.#jacketAskedAt >= JACKET_ASK_MS) {
				this.#jacketAskedAt = now;
				this.#sendToKeeper({ t: 'jacket' });
			}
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
		// A mate's higher level can grow cards in a world this player cannot walk yet
		const near = nearSpawn(this.world, this.coop.you);
		this.near =
			near && (near.underground || isRegionOpen(near.region, this.playerLevel)) ? near : null;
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
