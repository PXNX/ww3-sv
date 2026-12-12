import { expect, it } from 'vitest';
import { missingMessages } from '#lib/testing/messages.js';

it('has messages in every language', () => {
	expect(missingMessages(['boxfight_', 'mode_boxfight_'])).toEqual([]);
});
