/*
 * Meat Grinder rules, kept free of the DOM and of Svelte so they can be tested directly.
 *
 * A run is a sequence of gates: each round the player picks one of three gates and it changes the
 * size of their squad. A Soviet wave then charges; every enemy takes one soldier with them. The
 * squad that is left marches on to the next round, so banking soldiers for later is as important
 * as surviving the wave right in front of you.
 */
import { randomInt, shuffle, type Random } from '#lib/game/random.js';

export const STARTING_SOLDIERS = 12;
export const MAX_SOLDIERS = 99;
/** Points for a wave survived; the soldiers still standing are added on top */
export const WAVE_SCORE = 100;

export type GateKind = 'add' | 'subtract' | 'multiply' | 'divide';

export interface Gate {
	id: string;
	kind: GateKind;
	amount: number;
}

export interface Wave {
	round: number;
	enemies: number;
	gates: Gate[];
}

export interface BattleResult {
	enemies: number;
	losses: number;
	survivors: number;
	won: boolean;
}

export interface RunState {
	/** The wave waiting at the end of the current gate row */
	round: number;
	soldiers: number;
	enemies: number;
	gates: Gate[];
	gatesPassed: number;
	totalLost: number;
	lastBattle: BattleResult | null;
	score: number;
	over: boolean;
}

/** What happened between the last two states, for the page's short battle report */
export interface GateEvent extends BattleResult {
	gate: Gate;
	before: number;
	afterGate: number;
	round: number;
}

export function isPositive(gate: Gate): boolean {
	return gate.kind === 'add' || gate.kind === 'multiply';
}

/** Enemies grow a little faster every third wave, so the easy gates stop being enough */
export function enemyCount(round: number): number {
	return 3 + round * 2 + Math.floor(round / 3);
}

/** Applies one gate and keeps the squad inside the displayable range */
export function applyGate(soldiers: number, gate: Gate): number {
	const result =
		gate.kind === 'add'
			? soldiers + gate.amount
			: gate.kind === 'subtract'
				? soldiers - gate.amount
				: gate.kind === 'multiply'
					? soldiers * gate.amount
					: Math.floor(soldiers / gate.amount);
	return Math.max(0, Math.min(MAX_SOLDIERS, result));
}

/** One soldier for every enemy. Nobody left means the run ends right there. */
export function resolveBattle(soldiers: number, enemies: number): BattleResult {
	const losses = Math.min(soldiers, enemies);
	const survivors = soldiers - losses;
	return { enemies, losses, survivors, won: survivors > 0 };
}

/**
 * Three gates: at least one blue, at least one red. If none of them would survive the wave, the
 * strongest blue gate becomes a rescue reinforcement — the player always has a way forward, but a
 * rescue usually leaves only a couple of soldiers for the score and for the next wave.
 */
export function generateWave(round: number, soldiers: number, random: Random): Wave {
	const enemies = enemyCount(round);
	const gates: Gate[] = [
		{ id: '', kind: 'add', amount: randomInt(random, 2, enemies + 6) },
		random() < 0.45
			? { id: '', kind: 'multiply', amount: random() < 0.8 ? 2 : 3 }
			: { id: '', kind: 'add', amount: randomInt(random, 2, enemies + 4) },
		random() < 0.5
			? { id: '', kind: 'subtract', amount: randomInt(random, 2, Math.max(4, enemies)) }
			: { id: '', kind: 'divide', amount: random() < 0.8 ? 2 : 3 }
	];

	if (!gates.some((gate) => applyGate(soldiers, gate) > enemies)) {
		const best = gates.reduce((winner, gate) =>
			isPositive(gate) && applyGate(soldiers, gate) > applyGate(soldiers, winner) ? gate : winner
		);
		const rescue = Math.max(1, enemies + 2 - soldiers);
		gates[gates.indexOf(best)] = { id: '', kind: 'add', amount: rescue };
	}

	return {
		round,
		enemies,
		gates: shuffle(random, gates).map((gate, index) => ({ ...gate, id: String(index) }))
	};
}

export function createRun(random: Random): RunState {
	const wave = generateWave(1, STARTING_SOLDIERS, random);
	return {
		round: wave.round,
		soldiers: STARTING_SOLDIERS,
		enemies: wave.enemies,
		gates: wave.gates,
		gatesPassed: 0,
		totalLost: 0,
		lastBattle: null,
		score: STARTING_SOLDIERS,
		over: false
	};
}

/** Takes a gate, fights the wave and prepares the next row — or ends the run. */
export function chooseGate(
	state: RunState,
	gateId: string,
	random: Random
): { state: RunState; event: GateEvent | null } {
	if (state.over) return { state, event: null };
	const gate = state.gates.find((candidate) => candidate.id === gateId);
	if (!gate) return { state, event: null };

	const before = state.soldiers;
	const afterGate = applyGate(before, gate);
	const battle = resolveBattle(afterGate, state.enemies);
	const over = !battle.won;
	const round = over ? state.round : state.round + 1;
	const next = over ? null : generateWave(round, battle.survivors, random);

	return {
		state: {
			round,
			soldiers: battle.survivors,
			enemies: next?.enemies ?? state.enemies,
			gates: next?.gates ?? state.gates,
			gatesPassed: state.gatesPassed + 1,
			totalLost: state.totalLost + battle.losses,
			lastBattle: battle,
			score: (round - 1) * WAVE_SCORE + battle.survivors,
			over
		},
		event: { gate, before, afterGate, round: state.round, ...battle }
	};
}
