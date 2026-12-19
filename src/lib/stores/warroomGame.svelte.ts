/*
 * War Room game store: a turn-based wrapper around the campaign rules. There is no game loop;
 * every order is immediate, and the day only moves on when the player ends it.
 */
import {
	armisticeDays,
	battlePreview,
	buildFactory as buildFactoryRule,
	canBuild as canBuildRule,
	canOrder,
	canResolveCrisis as canResolveCrisisRule,
	canUseDirective as canUseDirectiveRule,
	resolveCrisis as resolveCrisisRule,
	useDirective as useDirectiveRule,
	canTrain as canTrainRule,
	createWarRoom,
	endTurn,
	finalScore,
	orderStack,
	slotsUsed as slotsUsedRule,
	supplyMap,
	train as trainRule,
	exerciseDivision,
	canExercise as canExerciseRule
} from '#lib/game/warroom/state.js';
import {
	escalationTier,
	REGIONS,
	REGION_IDS,
	areNeighbors,
	type FactoryId,
	type Owner,
	type RegionId,
	type TemplateId
} from '#lib/game/warroom/config.js';
import type { CrisisId, DirectiveId } from '#lib/game/warroom/council.js';
import {
	burst,
	pushHeadline,
	stepParticles,
	type BurstKind,
	type Headline,
	type Particle
} from '#lib/game/warroom/fx.js';
import type {
	Building,
	HistoryPoint,
	Division,
	Outcome,
	TrainingItem,
	WarRoomEvent,
	WarRoomState
} from '#lib/game/warroom/types.js';
import { haptic } from '#lib/haptic/haptic.svelte.js';
import {
	crisisTitle,
	directiveName,
	regionName,
	factoryName,
	templateName
} from '#lib/components/warroomText.js';
import { createRandom, randomSeed, type Random } from '#lib/game/random.js';
import { m } from '#lib/paraglide/messages.js';
import { highscores, type Highscores } from '#lib/services/highscore.js';
import { soundManager } from '#lib/sound/soundManager.svelte.js';
import { telegram } from '#lib/stores/telegram.svelte.js';
import type { SoundId } from '#lib/sound/sounds.js';

export type WarRoomStatus = 'ready' | 'playing' | 'over';

export const SCORE_KEY = ['warroom', 'score'] as const;

const initial = createWarRoom();

export interface WarRoomNote {
	id: number;
	text: string;
}

export interface WarRoomOptions {
	/** Injected for tests; defaults to the browser's local high scores */
	scores?: () => Highscores;
	/** Fixed seed for tests; a fresh random seed per run otherwise */
	seed?: () => number;
}

export class WarRoomGame {
	status = $state<WarRoomStatus>('ready');
	day = $state(1);
	armistice = $state(30);
	owner = $state.raw<Record<RegionId, Owner>>({ ...initial.owner });
	divisions = $state.raw<Record<RegionId, Division[]>>(initial.divisions);
	buildings = $state.raw<Building[]>([]);
	training = $state.raw<TrainingItem[]>([]);
	resources = $state.raw({ ...initial.resources });
	equipment = $state.raw({ ...initial.equipment });
	supply = $state.raw<Record<RegionId, number>>(supplyMap(initial));
	moved = $state.raw<RegionId[]>([]);
	outcome = $state.raw<Outcome | null>(null);
	score = $state(0);
	best = $state<number | null>(null);
	isNewBest = $state(false);
	/** The region whose details are open, and the stack waiting for an order */
	focused = $state<RegionId>('marsh');
	selected = $state<RegionId | null>(null);
	note = $state.raw<WarRoomNote | null>(null);
	/** Home front, the Pact's tier and the council's desk */
	stability = $state(70);
	kills = $state(0);
	losses = $state(0);
	tier = $state(0);
	crisis = $state.raw<CrisisId | null>(null);
	directiveUsed = $state.raw<DirectiveId | null>(null);
	/** Pro's second directive of the day, mirrored from the rules state */
	proDirectiveUsed = $state.raw<DirectiveId | null>(null);
	intelDays = $state(0);
	history = $state.raw<HistoryPoint[]>([]);
	crisesHandled = $state(0);
	/** Effects: the wire ticker, a shake counter and the pulses the map plays */
	headlines = $state.raw<Headline[]>([]);
	shake = $state.raw<{ key: number; power: number }>({ key: 0, power: 0 });
	pulses = $state.raw<{ id: number; region: RegionId; kind: BurstKind }[]>([]);
	particles = $state.raw<Particle[]>([]);

	/** Rules state, deliberately not reactive */
	state: WarRoomState;

	#scores: () => Highscores;
	#seed: () => number;
	#random: Random = createRandom(1);
	#noteId = 0;
	#fxId = 0;

	constructor({ scores = highscores, seed = randomSeed }: WarRoomOptions = {}) {
		this.#scores = scores;
		this.#seed = seed;
		this.state = createWarRoom();
		this.#sync();
	}

	/** Reads the stored best; call in the browser only */
	loadBest() {
		this.best = this.#scores().get(SCORE_KEY);
	}

	start() {
		this.#random = createRandom(this.#seed());
		this.state = createWarRoom();
		this.note = null;
		this.headlines = [];
		this.pulses = [];
		this.particles = [];
		this.isNewBest = false;
		this.outcome = null;
		this.score = 0;
		this.focused = 'marsh';
		this.status = 'playing';
		this.#sync();
		this.selected = 'marsh';
	}

	/** Tapping the map: an order when a stack is selected and the target is next to it, otherwise a selection */
	clickRegion(id: RegionId) {
		if (this.status !== 'playing') return;
		this.focused = id;
		const from = this.selected;
		if (from && from !== id) {
			if (areNeighbors(from, id) && canOrder(this.state, from, id)) {
				this.#order(from, id);
				return;
			}
			if (this.#canSelect(id)) this.selected = id;
			return;
		}
		if (from === id) {
			this.selected = null;
			return;
		}
		this.selected = this.#canSelect(id) ? id : null;
	}

	/** Selecting from a list: never executes an order, just takes command */
	selectRegion(id: RegionId) {
		this.focused = id;
		this.selected = this.#canSelect(id) ? id : null;
	}

	/** Opens the details of a region without touching the selection */
	focusRegion(id: RegionId) {
		this.focused = id;
	}

	clearSelection() {
		this.selected = null;
	}

	/** Gives the selected stack its order for the day */
	orderSelected(to: RegionId) {
		if (this.status !== 'playing' || !this.selected) return;
		if (!areNeighbors(this.selected, to) || !canOrder(this.state, this.selected, to)) {
			this.#note(m.warroom_toast_blocked());
			this.#play('ui-error', 0.7);
			return;
		}
		this.#order(this.selected, to);
	}

	/** Ends the day: production, training, morale and the Pact's counterattack */
	endTurn() {
		if (this.status !== 'playing') return;
		this.#run(endTurn(this.state, this.#random));
	}

	build(region: RegionId, factory: FactoryId) {
		if (this.status !== 'playing') return;
		if (!buildFactoryRule(this.state, region, factory)) {
			this.#play('ui-error', 0.6);
			return;
		}
		this.#note(m.warroom_toast_built({ factory: factoryName(factory) }));
		this.#play('blocks-place', 0.6);
		this.#sync();
	}

	train(template: TemplateId) {
		if (this.status !== 'playing') return;
		if (!trainRule(this.state, template)) {
			this.#play('ui-error', 0.6);
			return;
		}
		this.#note(m.warroom_toast_training({ template: templateName(template) }));
		this.#play('click', 0.6);
		this.#sync();
	}

	/** Answers the crisis on the desk */
	resolveCrisis(option: number) {
		if (this.status !== 'playing') return;
		if (!canResolveCrisisRule(this.state, option)) {
			this.#play('ui-error', 0.6);
			return;
		}
		this.#run(resolveCrisisRule(this.state, option));
	}

	canResolveCrisis(option: number): boolean {
		return canResolveCrisisRule(this.state, option);
	}

	useDirective(id: DirectiveId) {
		if (this.status !== 'playing') return;
		const pro = { pro: telegram().pro };
		if (!canUseDirectiveRule(this.state, id, pro)) {
			this.#play('ui-error', 0.6);
			return;
		}
		this.#run(useDirectiveRule(this.state, id, pro));
	}

	canUseDirective(id: DirectiveId): boolean {
		return canUseDirectiveRule(this.state, id, { pro: telegram().pro });
	}

	/** Advances the particles; the map calls it every frame */
	stepFx(dt: number) {
		if (this.particles.length > 0) this.particles = stepParticles(this.particles, dt);
	}

	exercise(region: RegionId) {
		if (this.status !== 'playing') return;
		// Check first: exercising mutates the state, and a refused order must leave it untouched
		if (!canExerciseRule(this.state, region) || !exerciseDivision(this.state, region)) {
			this.#play('ui-error', 0.6);
			return;
		}
		this.#note(m.warroom_toast_exercised({ region: regionName(region) }));
		this.#play('blocks-clear', 0.4);
		this.#sync();
	}

	canExercise(region: RegionId): boolean {
		return canExerciseRule(this.state, region);
	}

	canBuild(region: RegionId, factory: FactoryId): boolean {
		return canBuildRule(this.state, region, factory);
	}

	canTrain(template: TemplateId): boolean {
		return canTrainRule(this.state, template);
	}

	slotsUsed(region: RegionId): number {
		return slotsUsedRule(this.state, region);
	}

	slotsTotal(region: RegionId): number {
		return REGIONS.find((def) => def.id === region)?.slots ?? 0;
	}

	supplyAt(region: RegionId): number {
		return this.supply[region] ?? 0;
	}

	preview(from: RegionId, to: RegionId) {
		return battlePreview(this.state, from, to);
	}

	divisionCount(region: RegionId): number {
		return this.divisions[region]?.length ?? 0;
	}

	get selectedCount(): number {
		return this.selected ? this.divisionCount(this.selected) : 0;
	}

	#canSelect(id: RegionId): boolean {
		return (
			this.state.owner[id] === 'player' &&
			this.state.divisions[id].length > 0 &&
			!this.state.moved.includes(id)
		);
	}

	#order(from: RegionId, to: RegionId) {
		const events = orderStack(this.state, from, to, this.#random);
		if (events.some((event) => event.type === 'blocked')) {
			this.#note(m.warroom_toast_blocked());
			this.#play('ui-error', 0.7);
			return;
		}
		this.#run(events);
		this.selected = null;
	}

	#run(events: WarRoomEvent[]) {
		for (const event of events) this.#handle(event);
		this.#sync();
		if (this.state.outcome) this.#finish();
	}

	#handle(event: WarRoomEvent) {
		switch (event.type) {
			case 'move':
				this.#note(m.warroom_toast_moved({ region: regionName(event.to) }));
				this.#play('whoosh', 0.4);
				break;
			case 'blocked':
				this.#note(m.warroom_toast_blocked());
				this.#play('ui-error', 0.7);
				break;
			case 'battle': {
				const region = regionName(event.region);
				if (event.attacker === 'player') {
					if (event.won) {
						const text = m.warroom_toast_captured({ region, losses: event.attackerLosses });
						this.#note(text);
						this.#headline(text, 'good');
						this.#pulse(event.region, 'capture');
						this.#shake(0.5);
						this.#play('explosion-small', 0.7);
					} else {
						const text = m.warroom_toast_repelled({ region, losses: event.attackerLosses });
						this.#note(text);
						this.#headline(text, 'bad');
						this.#pulse(event.region, 'repelled');
						this.#shake(0.3);
						this.#play('hit', 0.8);
					}
				} else if (event.won) {
					const text = m.warroom_toast_pact_captured({ region });
					this.#note(text);
					this.#headline(text, 'bad');
					this.#pulse(event.region, 'lost');
					this.#shake(1);
					this.#play('alarm', 1);
				} else {
					const text = m.warroom_toast_held({ region });
					this.#note(text);
					this.#headline(text, 'good');
					this.#pulse(event.region, 'held');
					this.#play('chime', 0.6);
				}
				break;
			}
			case 'trained':
				this.#note(m.warroom_toast_trained({ template: templateName(event.template) }));
				this.#play('chime', 0.8);
				break;
			case 'built':
				this.#note(m.warroom_toast_built({ factory: factoryName(event.factory) }));
				this.#play('blocks-clear', 0.4);
				break;
			case 'crisis': {
				const text = m.warroom_toast_crisis({ title: crisisTitle(event.id) });
				this.#note(text);
				this.#headline(text, 'bad');
				this.#pulse('capital', 'crisis');
				this.#shake(0.6);
				this.#play('war-crisis', 0.8);
				break;
			}
			case 'crisisResolved':
				if (event.neglected) {
					const text = m.warroom_toast_neglected();
					this.#note(text);
					this.#headline(text, 'bad');
					this.#shake(0.4);
					this.#play('ui-error', 0.7);
				} else {
					this.#note(m.warroom_toast_resolved());
					this.#headline(crisisTitle(event.id), 'neutral');
					this.#play('war-stamp', 0.8);
				}
				break;
			case 'directive': {
				const text = m.warroom_toast_directive({ directive: directiveName(event.id) });
				this.#note(text);
				this.#headline(text, 'neutral');
				this.#play('war-stamp', 0.7);
				break;
			}
			case 'escalation': {
				const text =
					event.tier >= 2 ? m.warroom_toast_escalation_2() : m.warroom_toast_escalation_1();
				this.#note(text);
				this.#headline(text, 'bad');
				this.#shake(0.8);
				this.#play('war-escalate', 1);
				break;
			}
			case 'starved':
			case 'captured':
			case 'stability':
			case 'day':
			case 'over':
				break;
		}
	}

	#note(text: string) {
		this.note = { id: ++this.#noteId, text };
	}

	#play(id: SoundId, intensity: number) {
		soundManager().play(id, intensity);
		haptic().play(Math.min(0.8, intensity * 0.6));
	}

	#headline(text: string, tone: Headline['tone']) {
		this.headlines = pushHeadline(this.headlines, { id: ++this.#fxId, text, tone });
	}

	#shake(power: number) {
		this.shake = { key: this.shake.key + 1, power };
	}

	#pulse(region: RegionId, kind: BurstKind) {
		this.pulses = [...this.pulses.slice(-5), { id: ++this.#fxId, region, kind }];
		const def = REGIONS.find((entry) => entry.id === region);
		if (def) {
			this.particles = [...this.particles, ...burst(kind, def.x, def.y * 0.6, this.#random)].slice(
				-160
			);
		}
	}

	#sync() {
		const state = this.state;
		this.day = state.day;
		this.armistice = armisticeDays(state);
		this.owner = { ...state.owner };
		this.divisions = Object.fromEntries(
			REGION_IDS.map((id) => [id, [...state.divisions[id]]])
		) as Record<RegionId, Division[]>;
		this.buildings = [...state.buildings];
		this.training = [...state.training];
		this.resources = { ...state.resources };
		this.equipment = { ...state.equipment };
		this.supply = supplyMap(state);
		this.moved = [...state.moved];
		this.outcome = state.outcome;
		this.score = this.status === 'ready' ? 0 : finalScore(state);
		this.stability = state.stability;
		this.kills = state.kills;
		this.losses = state.losses;
		this.tier = escalationTier(state.day);
		this.crisis = state.crisis;
		this.directiveUsed = state.directiveUsed;
		this.proDirectiveUsed = state.proDirectiveUsed;
		this.intelDays = state.intelDays;
		this.history = [...state.history];
		this.crisesHandled = state.crisesHandled;
	}

	#finish() {
		if (this.status === 'over') return;
		const result = this.#scores().submit(SCORE_KEY, this.state.score);
		this.isNewBest = result.isNewBest;
		this.best = result.best;
		this.score = this.state.score;
		this.outcome = this.state.outcome;
		this.status = 'over';
		this.selected = null;
		this.#play(this.state.outcome === 'won' ? 'chime-big' : 'game-over', 1);
		this.#shake(this.state.outcome === 'won' ? 0.3 : 1);
	}

	/** Draws the campaign map onto the shared score card: zones, capitals and a front line */
	drawBoard = (context: CanvasRenderingContext2D, x: number, y: number, size: number) => {
		const ink = '#111111';
		context.fillStyle = '#e8e1bc';
		context.fillRect(x, y, size, size);
		context.strokeStyle = ink;
		context.lineWidth = Math.max(2, size * 0.012);
		context.strokeRect(x, y, size, size);

		const width = size * 0.86;
		const height = size * 0.64;
		const left = x + size * 0.07;
		const top = y + size * 0.17;
		const point = (id: RegionId) => {
			const def = REGIONS.find((region) => region.id === id)!;
			return { px: left + (def.x / 100) * width, py: top + (def.y / 100) * height };
		};

		context.strokeStyle = '#6a7c9b';
		context.lineWidth = Math.max(1, size * 0.008);
		for (const def of REGIONS) {
			for (const neighbor of def.neighbors) {
				if (REGION_IDS.indexOf(neighbor) <= REGION_IDS.indexOf(def.id)) continue;
				const a = point(def.id);
				const b = point(neighbor);
				context.beginPath();
				context.moveTo(a.px, a.py);
				context.lineTo(b.px, b.py);
				context.stroke();
			}
		}

		for (const id of REGION_IDS) {
			const { px, py } = point(id);
			context.fillStyle = this.owner[id] === 'player' ? '#4fa8d8' : '#e5484d';
			context.strokeStyle = ink;
			context.lineWidth = Math.max(1.5, size * 0.01);
			context.beginPath();
			context.arc(px, py, size * 0.035, 0, Math.PI * 2);
			context.fill();
			context.stroke();
		}
	};
}
