/*
 * Slow motion for the moment a big hit lands: after a dome breaks or several pieces go down at
 * once, the match runs at half speed for a short while so the collapse can be watched. Pure state,
 * stepped by the match; the physics itself is untouched, only fewer steps are run.
 */

/** How many match steps of half speed a moment earns */
export const SLOW_STEPS = 30;

export interface SlowMotion {
	/** Steps left; zero means normal speed */
	stepsLeft: number;
}

export const NO_SLOW_MOTION: SlowMotion = { stepsLeft: 0 };

/** Starts (or refreshes) slow motion for a big hit; a small one changes nothing */
export function startSlowMotion(state: SlowMotion, big: boolean): SlowMotion {
	return big ? { stepsLeft: SLOW_STEPS } : state;
}

/**
 * Consumes one step and says whether the world should advance: at half speed every other step is
 * held back, so the collapse plays twice as long.
 */
export function stepSlowMotion(state: SlowMotion): { state: SlowMotion; advance: boolean } {
	if (state.stepsLeft <= 0) return { state, advance: true };
	const stepsLeft = state.stepsLeft - 1;
	return { state: { stepsLeft }, advance: stepsLeft % 2 === 0 };
}
