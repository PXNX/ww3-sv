import { describe, expect, it } from 'vitest';
import {
	accuracy,
	advance,
	answer,
	beginMission,
	createStory,
	isComplete,
	MISSIONS,
	MISSION_COUNT,
	newProgress,
	parseProgress,
	progressOf,
	retryMission,
	withCurrentCampaign
} from './campaign';

const DAY = new Date(2026, 11, 3);

describe('story campaign', () => {
	it('starts at the first unanswered call, or at the finale when all are done', () => {
		expect(createStory(newProgress(DAY)).mission).toBe(0);
		expect(createStory({ day: '2026-12-03', completed: ['swarm'], misses: 0 }).mission).toBe(1);
		const done = MISSIONS.map((mission) => mission.id);
		expect(createStory({ day: '2026-12-03', completed: done, misses: 0 }).mission).toBe(
			MISSION_COUNT
		);
	});

	it('only reveals the answers after the briefing', () => {
		const briefing = createStory(newProgress(DAY));
		expect(answer(briefing, MISSIONS[0]!.correct)).toBe(briefing);
		expect(beginMission(briefing).phase).toBe('choice');
		expect(beginMission(briefing)).not.toBe(briefing);
	});

	it('remembers a right answer and moves to the next call', () => {
		const open = beginMission(createStory(newProgress(DAY)));
		const feedback = answer(open, MISSIONS[0]!.correct);
		expect(feedback.right).toBe(true);
		expect(feedback.completed).toEqual(['swarm']);
		expect(feedback.misses).toBe(0);
		const next = advance(feedback);
		expect(next.mission).toBe(1);
		expect(next.phase).toBe('briefing');
	});

	it('keeps a wrong call open and costs one accuracy point', () => {
		const open = beginMission(createStory(newProgress(DAY)));
		const wrong = (MISSIONS[0]!.correct + 1) % 3;
		const feedback = answer(open, wrong);
		expect(feedback.right).toBe(false);
		expect(feedback.completed).toEqual([]);
		expect(feedback.misses).toBe(1);
		expect(advance(feedback)).toBe(feedback);
		const retry = retryMission(feedback);
		expect(retry.phase).toBe('choice');
		expect(answer(retry, MISSIONS[0]!.correct).misses).toBe(1);
	});

	it('ignores answers outside the three options and retries after a right answer', () => {
		const open = beginMission(createStory(newProgress(DAY)));
		expect(answer(open, -1)).toBe(open);
		expect(answer(open, 3)).toBe(open);
		const right = answer(open, MISSIONS[0]!.correct);
		expect(retryMission(right)).toBe(right);
	});

	it('walks through every mission to the finale', () => {
		let state = createStory(newProgress(DAY));
		for (const mission of MISSIONS) {
			state = advance(answer(beginMission(state), mission.correct));
		}
		expect(state.mission).toBe(MISSION_COUNT);
		expect(isComplete(progressOf(state))).toBe(true);
		expect(accuracy(progressOf(state))).toBe(100);
		expect(advance(state)).toBe(state);
	});

	it('drops unknown or duplicate ids when reading a save', () => {
		const saved = parseProgress(
			{
				day: '2026-12-03',
				completed: ['swarm', 'swarm', 'nonsense', 'convoy', 7],
				misses: -4
			},
			DAY
		);
		expect(saved).toEqual({ day: '2026-12-03', completed: ['swarm', 'convoy'], misses: 0 });
		expect(parseProgress('nope', DAY)).toEqual(newProgress(DAY));
	});

	it('does not count already finished calls twice when resuming', () => {
		const progress = { day: '2026-12-03', completed: ['swarm'], misses: 2 };
		let state = beginMission(createStory(progress));
		state = answer(state, MISSIONS[1]!.correct);
		expect(state.completed).toEqual(['swarm', 'convoy']);
		expect(state.misses).toBe(2);
		expect(accuracy(progressOf(state))).toBe(50);
	});

	it('starts a fresh campaign on the next day', () => {
		const yesterday = {
			day: '2026-12-02',
			completed: MISSIONS.map((mission) => mission.id),
			misses: 3
		};
		expect(withCurrentCampaign(yesterday, DAY)).toEqual(newProgress(DAY));
		expect(isComplete(withCurrentCampaign(yesterday, DAY))).toBe(false);
		const today = { day: '2026-12-03', completed: ['swarm'], misses: 1 };
		expect(withCurrentCampaign(today, DAY)).toEqual(today);
	});
});
