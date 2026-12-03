/*
 * Raid Campaign store: drives the compact campaign engine, persists progress, and exposes
 * reactive HUD values for the route.
 */
import { createCampaign, setFiring, setMove, startCampaign, startMissionDialogue, answerDialogue, beginCombat, restartCampaign, stepCampaign, snapshotForHud, type CampaignState } from '#lib/game/raidcampaign/state.js';

const browser = typeof window !== 'undefined';

export const CAMPAIGN_KEY = 'raidcampaign:progress';

export interface CampaignSave {
	completed: number[];
	bestScore: number;
}

function loadSave(): CampaignSave {
	if (!browser) return { completed: [], bestScore: 0 };
	try {
		const raw = localStorage.getItem(CAMPAIGN_KEY);
		if (!raw) return { completed: [], bestScore: 0 };
		const parsed = JSON.parse(raw) as Partial<CampaignSave>;
		return {
			completed: Array.isArray(parsed.completed) ? parsed.completed.filter((n): n is number => Number.isInteger(n)) : [],
			bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
		};
	} catch {
		return { completed: [], bestScore: 0 };
	}
}

function writeSave(save: CampaignSave) {
	if (!browser) return;
	try { localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

export class RaidCampaignGame {
	state: CampaignState = $state(createCampaign());
	save: CampaignSave = $state(loadSave());
	hud = $derived(snapshotForHud(this.state));
	bestScore = $derived(this.save.bestScore);
	#raf: number | null = null;
	#last = 0;

	load() {
		this.save = loadSave();
	}

	startNew() {
		this.stop();
		this.state = createCampaign();
		startCampaign(this.state);
		this.#last = performance.now();
		this.#tick(this.#last);
	}

	continueFromSave() {
		this.stop();
		this.state = createCampaign();
		// resume at first incomplete mission
		const next = Math.min(6, this.save.completed.length);
		this.state.mission = next;
		this.state.completed = [...this.save.completed];
		if (next >= 6) { this.state.phase = 'won'; }
		else { this.state.phase = 'move'; }
		this.#last = performance.now();
		this.#tick(this.#last);
	}

	stop() {
		if (this.#raf !== null) { cancelAnimationFrame(this.#raf); this.#raf = null; }
	}

	#persist() {
		const completed = Array.from(new Set([...this.save.completed, ...this.state.completed])).sort((a, b) => a - b);
		const bestScore = Math.max(this.save.bestScore, this.state.score);
		const next = { completed, bestScore };
		if (next.bestScore !== this.save.bestScore || next.completed.length !== this.save.completed.length) {
			this.save = next;
			writeSave(this.save);
		}
	}

	#tick = (now: number) => {
		const dt = Math.min(50, now - this.#last);
		this.#last = now;
		stepCampaign(this.state, dt);
		if (this.state.phase === 'won' || this.state.phase === 'lost' || this.state.phase === 'move') {
			this.#persist();
		}
		this.#raf = requestAnimationFrame(this.#tick);
	};

	setMove(x: number, y: number) { setMove(this.state, x, y); }
	setFiring(firing: boolean) { setFiring(this.state, firing); }
	interact() { startMissionDialogue(this.state); }
	answer(pick: number) { answerDialogue(this.state, pick); }
	beginCombat() { beginCombat(this.state); }
	restart() { this.stop(); this.state = restartCampaign(); this.startNew(); }

	destroy() { this.stop(); }
}
