import { describe, expect, it } from 'vitest';
import { MISSION_COUNT } from '#lib/game/story/campaign.js';
import { answerDialogue, beginCombat, canInteract, createCampaign, startCampaign, startMissionDialogue, stepCampaign } from './state.js';

describe('raidcampaign state', () => {
	it('starts in intro and moves to move phase', () => {
		const s = createCampaign();
		expect(s.phase).toBe('intro');
		startCampaign(s);
		expect(s.phase).toBe('move');
		expect(s.mission).toBe(0);
	});

	it('can interact near first npc and start dialogue', () => {
		const s = createCampaign();
		startCampaign(s);
		s.player.x = s.npcs[0].x;
		s.player.y = s.npcs[0].y;
		expect(canInteract(s)).toBe(true);
		startMissionDialogue(s);
		expect(s.phase).toBe('dialogue');
		expect(s.dialogueMission).toBe(0);
	});

	it('wrong answer adds penalty enemies and right answer does not', () => {
		const wrong = createCampaign();
		startCampaign(wrong);
		wrong.player.x = wrong.npcs[0].x; wrong.player.y = wrong.npcs[0].y;
		startMissionDialogue(wrong);
		answerDialogue(wrong, 0); // mission 0 correct is 1
		expect(wrong.phase).toBe('debrief');
		expect(wrong.dialogueCorrect).toBe(false);
		expect(wrong.penaltyEnemies).toBeGreaterThan(0);

		const right = createCampaign();
		startCampaign(right);
		right.player.x = right.npcs[0].x; right.player.y = right.npcs[0].y;
		startMissionDialogue(right);
		answerDialogue(right, 1);
		expect(right.dialogueCorrect).toBe(true);
		expect(right.penaltyEnemies).toBe(0);
	});

	it('combat spawns enemies and clears to advance mission', () => {
		const s = createCampaign();
		startCampaign(s);
		s.player.x = s.npcs[0].x; s.player.y = s.npcs[0].y;
		startMissionDialogue(s);
		answerDialogue(s, 1);
		beginCombat(s);
		expect(s.phase).toBe('combat');
		expect(s.enemies.length).toBeGreaterThan(0);
		s.enemies = [];
		stepCampaign(s, 16);
		expect(s.mission).toBe(1);
		expect(s.completed).toContain(0);
		expect(s.phase).toBe('move');
	});

	it('can be won after completing all missions', () => {
		const s = createCampaign();
		startCampaign(s);
		for (let i = 0; i < MISSION_COUNT; i++) {
			s.mission = i;
			s.phase = 'combat';
			s.dialogueMission = i;
			s.enemies = [];
			s.bullets = [];
			stepCampaign(s, 16);
		}
		expect(s.phase).toBe('won');
		expect(s.completed.length).toBe(MISSION_COUNT);
	});
});
