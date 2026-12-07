import { expect, it } from 'vitest';
import { missingMessages } from '#lib/testing/messages.js';

it('has messages in every language', () => {
	expect(missingMessages(['pfand_', 'mode_pfand_'])).toEqual([]);
});
