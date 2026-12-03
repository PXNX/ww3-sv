/*
 * Raid Campaign: a linear, walkable top-down mini-campaign that reuses the Story Mode
 * characters/dialogue but plays like a raid - move, shoot, clear enemies, advance mission by mission.
 */
import { MISSIONS, MISSION_COUNT, type StoryCharacter } from '#lib/game/story/campaign.js';
import { getMissionLines, type MissionLines } from '#lib/game/story/lines.js';
import { lineOfSight, resolveCircle, steer } from '#lib/game/raid/geometry.js';
import type { Obstacle } from '#lib/game/raid/maps.js';
import { randomInt, type Random } from '#lib/game/random.js';

export const MAP_W = 960;
export const MAP_H = 640;
export const PLAYER_R = 18;
export const PLAYER_SPEED = 220;
export const PLAYER_HP = 120;
export const BULLET_SPEED = 760;
export const BULLET_R = 4;
export const BULLET_DAMAGE = 28;
export const FIRE_MS = 220;
export const ENEMY_R = 16;
export const ENEMY_SPEED = 72;
export const ENEMY_HP = 55;
export const ENEMY_DAMAGE = 12;
export const ENEMY_HIT_MS = 900;
export const NPC_R = 22;
export const INTERACT_R = 56;
export const PICKUP_SCORE = 25;

export type Phase = 'intro' | 'move' | 'dialogue' | 'combat' | 'debrief' | 'won' | 'lost';

export interface Vec { x: number; y: number }
export interface Bullet { x: number; y: number; vx: number; vy: number; life: number; enemy: boolean }
export interface Enemy { id: number; x: number; y: number; hp: number; maxHp: number; hitCd: number }
export interface Npc { mission: number; character: StoryCharacter; x: number; y: number }
export interface MissionDef { mission: number; npc: Npc; spawns: Vec[]; enemyCount: number; }

export interface CampaignState {
	phase: Phase;
	mission: number; // 0..6
	completed: number[]; // mission indices completed
	player: { x: number; y: number; hp: number; maxHp: number; fireCd: number; facing: number };
	enemies: Enemy[];
	bullets: Bullet[];
	npcs: Npc[];
	obstacles: Obstacle[];
	move: Vec;
	firing: boolean;
	score: number;
	kills: number;
	timeMs: number;
	dialogueMission: number | null;
	dialoguePick: number | null;
	dialogueCorrect: boolean | null;
	penaltyEnemies: number; // extra enemies for wrong answer
	log: string[];
	nextEnemyId: number;
}

export interface MissionPlan extends MissionDef {}

const OBSTACLES: readonly Obstacle[] = [
	{ x: 180, y: 150, r: 34, kind: 'rock', seed: 1 }, { x: 320, y: 130, r: 28, kind: 'tree', seed: 2 }, { x: 480, y: 170, r: 40, kind: 'wreck', seed: 3 },
	{ x: 760, y: 140, r: 36, kind: 'rock', seed: 4 }, { x: 820, y: 300, r: 30, kind: 'tree', seed: 5 }, { x: 640, y: 320, r: 44, kind: 'wreck', seed: 6 },
	{ x: 350, y: 340, r: 32, kind: 'rock', seed: 7 }, { x: 160, y: 360, r: 38, kind: 'tree', seed: 8 }, { x: 520, y: 470, r: 36, kind: 'rock', seed: 9 },
	{ x: 760, y: 500, r: 42, kind: 'wreck', seed: 10 }, { x: 240, y: 520, r: 30, kind: 'tree', seed: 11 }, { x: 860, y: 520, r: 28, kind: 'rock', seed: 12 },
];

function missionNpcs(): Npc[] {
	const spots: Vec[] = [
		{ x: 140, y: 120 }, { x: 820, y: 120 },
		{ x: 820, y: 320 }, { x: 140, y: 320 },
		{ x: 140, y: 520 }, { x: 820, y: 520 },
	];
	return MISSIONS.map((m, i) => ({ mission: i, character: m.character, x: spots[i].x, y: spots[i].y }));
}

function missionSpawns(mission: number): Vec[] {
	const cx = MAP_W / 2, cy = MAP_H / 2;
	const rings: Vec[][] = [
		[{x:cx,y:80},{x:cx-120,y:100},{x:cx+120,y:100},{x:80,y:cy},{x:MAP_W-80,y:cy}],
		[{x:MAP_W-80,y:80},{x:MAP_W-140,y:180},{x:cx,y:80},{x:cx+100,y:MAP_H-80},{x:80,y:MAP_H-80},{x:MAP_W-80,y:cy}],
		[{x:80,y:80},{x:cx,y:80},{x:MAP_W-80,y:80},{x:80,y:MAP_H-80},{x:MAP_W-80,y:MAP_H-80},{x:cx,y:MAP_H-80}],
		[{x:80,y:cy},{x:MAP_W-80,y:cy},{x:cx,y:80},{x:cx,y:MAP_H-80},{x:200,y:100},{x:760,y:540},{x:760,y:100}],
		[{x:80,y:80},{x:MAP_W-80,y:80},{x:80,y:MAP_H-80},{x:MAP_W-80,y:MAP_H-80},{x:cx,y:80},{x:cx,y:MAP_H-80},{x:80,y:cy},{x:MAP_W-80,y:cy}],
		[{x:80,y:80},{x:MAP_W-80,y:80},{x:80,y:MAP_H-80},{x:MAP_W-80,y:MAP_H-80},{x:cx,y:80},{x:cx,y:MAP_H-80},{x:80,y:cy},{x:MAP_W-80,y:cy},{x:cx,y:cy}],
	];
	return rings[mission] ?? rings[rings.length - 1];
}

function enemyCountFor(mission: number): number {
	return 4 + mission * 2; // 4,6,8,10,12,14
}

export function createCampaign(): CampaignState {
	return {
		phase: 'intro',
		mission: 0,
		completed: [],
		player: { x: 480, y: 560, hp: PLAYER_HP, maxHp: PLAYER_HP, fireCd: 0, facing: -Math.PI / 2 },
		enemies: [],
		bullets: [],
		npcs: missionNpcs(),
		obstacles: OBSTACLES.map(o => ({ ...o })),
		move: { x: 0, y: 0 },
		firing: false,
		score: 0,
		kills: 0,
		timeMs: 0,
		dialogueMission: null,
		dialoguePick: null,
		dialogueCorrect: null,
		penaltyEnemies: 0,
		log: [],
		nextEnemyId: 1,
	};
}

export function setMove(state: CampaignState, x: number, y: number) { state.move.x = x; state.move.y = y; }
export function setFiring(state: CampaignState, firing: boolean) { state.firing = firing; }

export function currentNpc(state: CampaignState): Npc | null {
	if (state.mission >= MISSION_COUNT) return null;
	return state.npcs.find(n => n.mission === state.mission) ?? null;
}

export function canInteract(state: CampaignState): boolean {
	if (state.phase !== 'move') return false;
	const npc = currentNpc(state);
	if (!npc) return false;
	return Math.hypot(state.player.x - npc.x, state.player.y - npc.y) <= INTERACT_R;
}

export function startMissionDialogue(state: CampaignState) {
	if (!canInteract(state)) return;
	state.phase = 'dialogue';
	state.dialogueMission = state.mission;
	state.dialoguePick = null;
	state.dialogueCorrect = null;
}

export function answerDialogue(state: CampaignState, pick: number) {
	if (state.phase !== 'dialogue' || state.dialogueMission === null) return;
	const mission = MISSIONS[state.dialogueMission];
	const correct = pick === mission.correct;
	state.dialoguePick = pick;
	state.dialogueCorrect = correct;
	state.penaltyEnemies = correct ? 0 : 2;
	state.phase = 'debrief';
}

export function beginCombat(state: CampaignState) {
	if (state.phase !== 'debrief' || state.dialogueMission === null) return;
	spawnEnemies(state, state.dialogueMission);
	state.phase = 'combat';
}

function spawnEnemies(state: CampaignState, mission: number) {
	const spawns = missionSpawns(mission);
	const count = enemyCountFor(mission) + state.penaltyEnemies;
	state.enemies = [];
	for (let i = 0; i < count; i++) {
		const s = spawns[i % spawns.length];
		const jitterA = (i * 2.399963) % (Math.PI * 2);
		const jitterR = 12 + (i % 3) * 8;
		state.enemies.push({
			id: state.nextEnemyId++,
			x: Math.max(ENEMY_R, Math.min(MAP_W - ENEMY_R, s.x + Math.cos(jitterA) * jitterR)),
			y: Math.max(ENEMY_R, Math.min(MAP_H - ENEMY_R, s.y + Math.sin(jitterA) * jitterR)),
			hp: ENEMY_HP + mission * 6,
			maxHp: ENEMY_HP + mission * 6,
			hitCd: 0,
		});
	}
}

export function advanceAfterCombat(state: CampaignState) {
	if (state.phase !== 'combat') return;
	if (state.enemies.length > 0) return;
	const mIdx = state.dialogueMission ?? state.mission;
	if (!state.completed.includes(mIdx)) state.completed.push(mIdx);
	state.score += 150 + mIdx * 40;
	state.mission = mIdx + 1;
	state.dialogueMission = null;
	state.dialoguePick = null;
	state.dialogueCorrect = null;
	state.penaltyEnemies = 0;
	state.bullets = [];
	if (state.mission >= MISSION_COUNT) state.phase = 'won';
	else state.phase = 'move';
}

export function startCampaign(state: CampaignState) {
	if (state.phase !== 'intro') return;
	state.phase = 'move';
}

export function restartCampaign(): CampaignState { return createCampaign(); }

function nearestEnemy(state: CampaignState): Enemy | null {
	let best: Enemy | null = null;
	let bestD = Infinity;
	for (const e of state.enemies) {
		const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
		if (d < bestD) { bestD = d; best = e; }
	}
	return best;
}

export function stepCampaign(state: CampaignState, dtMs: number) {
	if (state.phase === 'won' || state.phase === 'lost' || state.phase === 'intro') return;
	if (state.phase === 'dialogue' || state.phase === 'debrief') return;
	state.timeMs += dtMs;
	const dt = dtMs / 1000;

	// player movement
	const mv = state.move;
	let dx = mv.x, dy = mv.y;
	const len = Math.hypot(dx, dy);
	if (len > 1) { dx /= len; dy /= len; }
	if (len > 0.01) {
		state.player.x += dx * PLAYER_SPEED * dt;
		state.player.y += dy * PLAYER_SPEED * dt;
		state.player.facing = Math.atan2(dy, dx);
	}
	resolveCircle(state.player, PLAYER_R, state.obstacles, MAP_W, MAP_H);

	// firing
	state.player.fireCd = Math.max(0, state.player.fireCd - dtMs);
	if (state.firing && state.player.fireCd <= 0 && state.phase === 'combat') {
		const target = nearestEnemy(state);
		let angle = state.player.facing;
		if (target) angle = Math.atan2(target.y - state.player.y, target.x - state.player.x);
		state.player.facing = angle;
		state.bullets.push({
			x: state.player.x + Math.cos(angle) * (PLAYER_R + 6),
			y: state.player.y + Math.sin(angle) * (PLAYER_R + 6),
			vx: Math.cos(angle) * BULLET_SPEED,
			vy: Math.sin(angle) * BULLET_SPEED,
			life: 1200,
			enemy: false,
		});
		state.player.fireCd = FIRE_MS;
	}

	// bullets
	for (let i = state.bullets.length - 1; i >= 0; i--) {
		const b = state.bullets[i];
		b.x += b.vx * dt;
		b.y += b.vy * dt;
		b.life -= dtMs;
		let dead = b.life <= 0 || b.x < 0 || b.y < 0 || b.x > MAP_W || b.y > MAP_H;
		if (!dead) {
			for (const o of state.obstacles) {
				if (Math.hypot(b.x - o.x, b.y - o.y) < o.r) { dead = true; break; }
			}
		}
		if (dead) { state.bullets.splice(i, 1); continue; }
		if (!b.enemy) {
			for (let j = state.enemies.length - 1; j >= 0; j--) {
				const e = state.enemies[j];
				if (Math.hypot(b.x - e.x, b.y - e.y) < ENEMY_R + BULLET_R) {
					e.hp -= BULLET_DAMAGE;
					state.bullets.splice(i, 1);
					if (e.hp <= 0) {
						state.enemies.splice(j, 1);
						state.kills++;
						state.score += PICKUP_SCORE;
					}
					dead = true;
					break;
				}
			}
			if (dead) continue;
		} else {
			if (Math.hypot(b.x - state.player.x, b.y - state.player.y) < PLAYER_R + BULLET_R) {
				state.player.hp -= 10;
				state.bullets.splice(i, 1);
				if (state.player.hp <= 0) { state.player.hp = 0; state.phase = 'lost'; }
				continue;
			}
		}
	}

	// enemies
	for (const e of state.enemies) {
		e.hitCd = Math.max(0, e.hitCd - dtMs);
		const dxE = state.player.x - e.x;
		const dyE = state.player.y - e.y;
		const dE = Math.hypot(dxE, dyE) || 1;
		const dir = steer(state.obstacles, e.x, e.y, ENEMY_R, dxE / dE, dyE / dE);
		e.x += dir.x * ENEMY_SPEED * dt;
		e.y += dir.y * ENEMY_SPEED * dt;
		resolveCircle(e, ENEMY_R, state.obstacles, MAP_W, MAP_H);
		if (dE < ENEMY_R + PLAYER_R + 2 && e.hitCd <= 0) {
			state.player.hp -= ENEMY_DAMAGE;
			e.hitCd = ENEMY_HIT_MS;
			if (state.player.hp <= 0) { state.player.hp = 0; state.phase = 'lost'; }
		}
	}

	if (state.phase === 'combat' && state.enemies.length === 0) {
		advanceAfterCombat(state);
	}
}

export function missionTitle(mission: number): string {
	const defs = ['swarm', 'convoy', 'ledger', 'prices', 'uplink', 'target'];
	return defs[mission] ?? 'mission';
}

export function snapshotForHud(state: CampaignState) {
	return {
		phase: state.phase,
		mission: state.mission,
		missionsTotal: MISSION_COUNT,
		hp: state.player.hp,
		maxHp: state.player.maxHp,
		score: state.score,
		kills: state.kills,
		enemies: state.enemies.length,
		completed: state.completed.length,
		canInteract: canInteract(state),
		activeNpc: currentNpc(state),
		dialogueMission: state.dialogueMission,
		dialoguePick: state.dialoguePick,
		dialogueCorrect: state.dialogueCorrect,
	};
}
